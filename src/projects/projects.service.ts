import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateProjectDto } from '../dto/projects/create-project.dto.js';
import type { ProjectMembersDto } from '../dto/projects/project-members.dto.js';
import type { UpdateProjectDto } from '../dto/projects/update-project.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CACHE_KEYS } from '../redis/cache-keys.js';
import { RedisService } from '../redis/redis.service.js';
import type { ProjectResponse } from './types/project.types.js';

type ProjectWithMembers = {
  id: string;
  name: string;
  description: string;
  createdById: string;
  members: { userId: string }[];
};

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async findAll(userId: string): Promise<ProjectResponse[]> {
    return this.redis.withCache(CACHE_KEYS.projects.list(userId), () =>
      this.prisma.project
        .findMany({
          where: {
            OR: [{ createdById: userId }, { members: { some: { userId } } }],
          },
          include: { members: { select: { userId: true } } },
          orderBy: { createdAt: 'desc' },
        })
        .then((projects) =>
          projects.map((project) => this.toResponse(project)),
        ),
    );
  }

  async findOne(projectId: string, userId: string): Promise<ProjectResponse> {
    return this.redis.withCache(
      CACHE_KEYS.projects.detail(userId, projectId),
      async () => {
        const project = await this.prisma.project.findFirst({
          where: {
            id: projectId,
            OR: [{ createdById: userId }, { members: { some: { userId } } }],
          },
          include: { members: { select: { userId: true } } },
        });

        if (!project) {
          throw new NotFoundException('Project not found.');
        }

        return this.toResponse(project);
      },
    );
  }

  async create(
    input: CreateProjectDto,
    userId: string,
  ): Promise<ProjectResponse> {
    const memberIds = [...new Set([...(input.memberIds ?? []), userId])];
    await this.assertUsersExist(memberIds);

    const project = await this.prisma.project.create({
      data: {
        name: input.name.trim(),
        description: input.description?.trim() ?? '',
        createdById: userId,
        members: {
          create: memberIds.map((memberId) => ({ userId: memberId })),
        },
      },
      include: { members: { select: { userId: true } } },
    });

    await this.invalidateRelatedCaches();
    return this.toResponse(project);
  }

  async update(
    projectId: string,
    userId: string,
    input: UpdateProjectDto,
  ): Promise<ProjectResponse> {
    await this.findForCreator(projectId, userId);

    const project = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description.trim() }
          : {}),
      },
      include: { members: { select: { userId: true } } },
    });

    await this.invalidateRelatedCaches();
    return this.toResponse(project);
  }

  async remove(projectId: string, userId: string): Promise<void> {
    await this.findForCreator(projectId, userId);
    await this.prisma.project.delete({ where: { id: projectId } });
    await this.invalidateRelatedCaches();
  }

  async setMembers(
    projectId: string,
    userId: string,
    input: ProjectMembersDto,
  ): Promise<ProjectResponse> {
    const project = await this.findForCreator(projectId, userId);
    const memberIds = [...new Set([...input.userIds, project.createdById])];
    await this.assertUsersExist(memberIds);

    const removedMemberIds = project.members
      .map((member) => member.userId)
      .filter((memberId) => !memberIds.includes(memberId));
    await this.unassignTasks(projectId, removedMemberIds);

    await this.prisma.projectMember.deleteMany({
      where: { projectId, userId: { notIn: memberIds } },
    });
    await this.prisma.projectMember.createMany({
      data: memberIds.map((memberId) => ({ projectId, userId: memberId })),
      skipDuplicates: true,
    });
    await this.invalidateRelatedCaches();

    return this.toResponse(await this.findForCreator(projectId, userId));
  }

  async addMembers(
    projectId: string,
    userId: string,
    input: ProjectMembersDto,
  ): Promise<ProjectResponse> {
    await this.findForCreator(projectId, userId);
    await this.assertUsersExist(input.userIds);
    await this.prisma.projectMember.createMany({
      data: input.userIds.map((memberId) => ({ projectId, userId: memberId })),
      skipDuplicates: true,
    });
    await this.invalidateRelatedCaches();

    return this.toResponse(await this.findForCreator(projectId, userId));
  }

  async removeMember(
    projectId: string,
    userId: string,
    memberId: string,
  ): Promise<ProjectResponse> {
    const project = await this.findForCreator(projectId, userId);

    if (memberId === project.createdById) {
      throw new BadRequestException('The project creator cannot be removed.');
    }

    await this.unassignTasks(projectId, [memberId]);
    await this.prisma.projectMember.deleteMany({
      where: { projectId, userId: memberId },
    });
    await this.invalidateRelatedCaches();

    return this.toResponse(await this.findForCreator(projectId, userId));
  }

  private async unassignTasks(
    projectId: string,
    memberIds: string[],
  ): Promise<void> {
    if (memberIds.length === 0) {
      return;
    }

    await this.prisma.task.updateMany({
      where: { projectId, assigneeId: { in: memberIds } },
      data: { assigneeId: null },
    });
  }

  private async findForCreator(
    projectId: string,
    userId: string,
  ): Promise<ProjectWithMembers> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: { members: { select: { userId: true } } },
    });

    if (!project) {
      throw new NotFoundException('Project not found.');
    }

    if (project.createdById !== userId) {
      throw new ForbiddenException(
        'Only the project creator can perform this action.',
      );
    }

    return project;
  }

  private async assertUsersExist(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids)];

    if (uniqueIds.length === 0) {
      return;
    }

    const count = await this.prisma.user.count({
      where: { id: { in: uniqueIds } },
    });

    if (count !== uniqueIds.length) {
      throw new BadRequestException('One or more users do not exist.');
    }
  }

  private async invalidateRelatedCaches(): Promise<void> {
    await this.redis.invalidate(CACHE_KEYS.projects.all);
    await this.redis.invalidate(CACHE_KEYS.tasks.all);
  }

  private toResponse(project: ProjectWithMembers): ProjectResponse {
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      createdById: project.createdById,
      memberIds: project.members.map((member) => member.userId),
    };
  }
}

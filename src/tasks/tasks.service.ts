import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TaskPriority, TaskStatus } from '@prisma/client';
import { CreateTaskDto } from '../dto/tasks/create-task.dto.js';
import { TaskQueryDto } from '../dto/tasks/task-query.dto.js';
import { UpdateTaskDto } from '../dto/tasks/update-task.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CACHE_KEYS } from '../redis/cache-keys.js';
import { RedisService } from '../redis/redis.service.js';
import type {
  TaskListResult,
  TaskRecord,
  TaskResponse,
} from './types/task.types.js';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async findAll(query: TaskQueryDto, userId: string): Promise<TaskListResult> {
    return this.redis.withCache(
      CACHE_KEYS.tasks.list(userId, query),
      async () => {
        const search = query.search?.trim();
        const where: Prisma.TaskWhereInput = {
          project: {
            OR: [{ createdById: userId }, { members: { some: { userId } } }],
          },
          ...(query.projectId ? { projectId: query.projectId } : {}),
          ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
          ...(query.status ? { status: query.status } : {}),
          ...(query.priority ? { priority: query.priority } : {}),
          ...(search
            ? {
                title: { contains: search, mode: Prisma.QueryMode.insensitive },
              }
            : {}),
        };

        const total = await this.prisma.task.count({ where });
        const paginated = query.page !== undefined || query.limit !== undefined;
        const page = query.page ?? 1;
        const limit = paginated ? (query.limit ?? 10) : total;
        const tasks = await this.prisma.task.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          ...(paginated ? { skip: (page - 1) * limit, take: limit } : {}),
        });

        return {
          tasks: tasks.map((task) => this.toResponse(task)),
          total,
          page,
          limit,
          totalPages: paginated
            ? Math.ceil(total / (limit || 1))
            : total > 0
              ? 1
              : 0,
        };
      },
    );
  }

  async findOne(taskId: string, userId: string): Promise<TaskResponse> {
    return this.redis.withCache(CACHE_KEYS.tasks.detail(userId, taskId), () =>
      this.findAccessibleTask(taskId, userId).then((task) =>
        this.toResponse(task),
      ),
    );
  }

  async create(input: CreateTaskDto, userId: string): Promise<TaskResponse> {
    const project = await this.findAccessibleProject(input.projectId, userId);
    await this.assertAssigneeInProject(
      input.projectId,
      input.assigneeId,
      project.createdById,
    );

    const task = await this.prisma.task.create({
      data: {
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        status: input.status ?? TaskStatus.TODO,
        priority: input.priority ?? TaskPriority.MEDIUM,
        assigneeId: input.assigneeId,
        projectId: input.projectId,
        createdById: userId,
        dueDate: input.dueDate ? this.parseDueDate(input.dueDate) : null,
      },
    });

    await this.redis.invalidate(CACHE_KEYS.tasks.all);
    return this.toResponse(task);
  }

  async update(
    taskId: string,
    userId: string,
    input: UpdateTaskDto,
  ): Promise<TaskResponse> {
    const task = await this.findAccessibleTask(taskId, userId);
    this.assertCanModify(task, userId);

    const nextProjectId = input.projectId ?? task.projectId;
    if (nextProjectId !== task.projectId) {
      const nextProject = await this.findAccessibleProject(
        nextProjectId,
        userId,
      );
      const assigneeId = input.assigneeId ?? task.assigneeId;
      if (assigneeId) {
        await this.assertAssigneeInProject(
          nextProjectId,
          assigneeId,
          nextProject.createdById,
        );
      }
    } else if (input.assigneeId && input.assigneeId !== task.assigneeId) {
      await this.assertAssigneeInProject(
        task.projectId,
        input.assigneeId,
        task.project.createdById,
      );
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description.trim() }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.assigneeId !== undefined
          ? { assigneeId: input.assigneeId }
          : {}),
        ...(input.projectId !== undefined
          ? { projectId: input.projectId }
          : {}),
        ...(input.dueDate !== undefined
          ? { dueDate: input.dueDate ? this.parseDueDate(input.dueDate) : null }
          : {}),
      },
    });

    await this.redis.invalidate(CACHE_KEYS.tasks.all);
    return this.toResponse(updated);
  }

  async remove(taskId: string, userId: string): Promise<void> {
    const task = await this.findAccessibleTask(taskId, userId);
    this.assertCanModify(task, userId);
    await this.prisma.task.delete({ where: { id: taskId } });
    await this.redis.invalidate(CACHE_KEYS.tasks.all);
  }

  private async findAccessibleTask(
    taskId: string,
    userId: string,
  ): Promise<TaskRecord> {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        project: {
          OR: [{ createdById: userId }, { members: { some: { userId } } }],
        },
      },
      include: { project: { select: { createdById: true } } },
    });

    if (!task) {
      throw new NotFoundException('Task not found.');
    }

    return task;
  }

  private async findAccessibleProject(projectId: string, userId: string) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [{ createdById: userId }, { members: { some: { userId } } }],
      },
      select: { id: true, createdById: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found.');
    }

    return project;
  }

  private async assertAssigneeInProject(
    projectId: string,
    assigneeId: string,
    creatorId: string,
  ): Promise<void> {
    if (assigneeId === creatorId) {
      return;
    }

    const membership = await this.prisma.projectMember.findFirst({
      where: { projectId, userId: assigneeId },
      select: { userId: true },
    });

    if (!membership) {
      throw new BadRequestException('Assignee must be a project member.');
    }
  }

  private assertCanModify(task: TaskRecord, userId: string): void {
    const allowed =
      task.createdById === userId ||
      task.assigneeId === userId ||
      task.project.createdById === userId;

    if (!allowed) {
      throw new ForbiddenException(
        'Only the task creator, assignee, or project creator can modify this task.',
      );
    }
  }

  private parseDueDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }

  private toResponse(task: Omit<TaskRecord, 'project'>): TaskResponse {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assigneeId: task.assigneeId ?? '',
      projectId: task.projectId,
      dueDate: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : '',
    };
  }
}

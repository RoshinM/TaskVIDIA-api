import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { CreateProjectDto } from '../dto/projects/create-project.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from './projects.service.js';

const creatorId = 'c1f1a5b2-1d4e-4c6a-9a0f-7b6f8c2d3e11';
const memberId = '6fbff54a-0a72-4c9d-a34c-04f30e9d6891';
const projectId = '2d8f4c6a-9b1e-4f40-8a2c-3e5d7f9a1b64';

const projectRecord = {
  id: projectId,
  name: 'Website refresh',
  description: 'A clearer, more considered home.',
  createdById: creatorId,
};

describe('ProjectsService', () => {
  const prisma = {
    project: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    projectMember: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    user: {
      count: vi.fn(),
    },
  };
  let service: ProjectsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);
    vi.clearAllMocks();
  });

  it('returns projects as flat objects with memberIds', async () => {
    prisma.project.findMany.mockResolvedValue([
      { ...projectRecord, members: [{ userId: creatorId }] },
    ]);

    await expect(service.findAll(creatorId)).resolves.toEqual([
      { ...projectRecord, memberIds: [creatorId] },
    ]);
    expect(prisma.project.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { createdById: creatorId },
            { members: { some: { userId: creatorId } } },
          ],
        },
      }),
    );
  });

  it('hides inaccessible projects', async () => {
    prisma.project.findFirst.mockResolvedValue(null);

    await expect(service.findOne(projectId, memberId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('uses the authenticated user as creator and adds them as a member', async () => {
    prisma.user.count.mockResolvedValue(2);
    prisma.project.create.mockResolvedValue({
      ...projectRecord,
      members: [{ userId: memberId }, { userId: creatorId }],
    });

    const input: CreateProjectDto = {
      name: '  Website refresh  ',
      memberIds: [memberId],
    };

    await service.create(input, creatorId);

    expect(prisma.project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Website refresh',
          createdById: creatorId,
          members: {
            create: [{ userId: memberId }, { userId: creatorId }],
          },
        }),
      }),
    );
  });

  it('does not allow non-creators to update a project', async () => {
    prisma.project.findUnique.mockResolvedValue({
      ...projectRecord,
      members: [],
    });

    await expect(
      service.update(projectId, memberId, { name: 'Changed' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('adds members only as the creator', async () => {
    prisma.project.findUnique
      .mockResolvedValueOnce({ ...projectRecord, members: [] })
      .mockResolvedValueOnce({
        ...projectRecord,
        members: [{ userId: memberId }],
      });
    prisma.user.count.mockResolvedValue(1);
    prisma.projectMember.createMany.mockResolvedValue({ count: 1 });

    await expect(
      service.addMembers(projectId, creatorId, { userIds: [memberId] }),
    ).resolves.toEqual({
      ...projectRecord,
      memberIds: [memberId],
    });
    expect(prisma.projectMember.createMany).toHaveBeenCalledWith({
      data: [{ projectId, userId: memberId }],
      skipDuplicates: true,
    });
  });

  it('replaces members through setMembers and keeps the creator', async () => {
    prisma.project.findUnique
      .mockResolvedValueOnce({ ...projectRecord, members: [] })
      .mockResolvedValueOnce({
        ...projectRecord,
        members: [{ userId: creatorId }, { userId: memberId }],
      });
    prisma.user.count.mockResolvedValue(2);
    prisma.projectMember.deleteMany.mockResolvedValue({ count: 1 });
    prisma.projectMember.createMany.mockResolvedValue({ count: 2 });

    await expect(
      service.setMembers(projectId, creatorId, { userIds: [memberId] }),
    ).resolves.toEqual({
      ...projectRecord,
      memberIds: [creatorId, memberId],
    });
    expect(prisma.projectMember.deleteMany).toHaveBeenCalledWith({
      where: { projectId, userId: { notIn: [memberId, creatorId] } },
    });
    expect(prisma.projectMember.createMany).toHaveBeenCalledWith({
      data: [
        { projectId, userId: memberId },
        { projectId, userId: creatorId },
      ],
      skipDuplicates: true,
    });
  });

  it('does not allow removing the creator from members', async () => {
    prisma.project.findUnique.mockResolvedValue({
      ...projectRecord,
      members: [{ userId: creatorId }],
    });

    await expect(
      service.removeMember(projectId, creatorId, creatorId),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { HealthService } from './health.service.js';

describe('HealthService', () => {
  const prisma = { $queryRaw: vi.fn() };
  let service: HealthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
    vi.clearAllMocks();
  });

  it('reports connected when the database responds', async () => {
    prisma.$queryRaw.mockResolvedValue([{ result: 1 }]);

    await expect(service.check()).resolves.toMatchObject({
      ok: true,
      service: 'taskvidia-api',
      database: 'connected',
    });
  });

  it('reports disconnected when the database query fails', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('database unavailable'));

    await expect(service.check()).resolves.toMatchObject({
      ok: false,
      service: 'taskvidia-api',
      database: 'disconnected',
    });
  });
});

import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CACHE_KEYS } from '../redis/cache-keys.js';
import { RedisService } from '../redis/redis.service.js';
import type { SafeUser } from './types/user.types.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async findAll(query?: string): Promise<SafeUser[]> {
    return this.redis.withCache(CACHE_KEYS.users.search(query), () => {
      const search = query?.trim();
      const where: Prisma.UserWhereInput = search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {};

      return this.prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
        },
        orderBy: [{ name: 'asc' }, { email: 'asc' }],
      });
    });
  }
}

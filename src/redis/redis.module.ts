import { Global, Module } from '@nestjs/common';
import { RedisRateLimitGuard } from '../common/guards/redis-rate-limit.guard.js';
import { RedisService } from './redis.service.js';

@Global()
@Module({
  providers: [RedisService, RedisRateLimitGuard],
  exports: [RedisService, RedisRateLimitGuard],
})
export class RedisModule {}

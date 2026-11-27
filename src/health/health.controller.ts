import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator.js';
import { HealthService } from './health.service.js';

@ApiTags('Health')
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Health check including database connectivity' })
  @ApiResponse({
    status: 200,
    description: 'Service and database are reachable.',
    schema: {
      example: {
        ok: true,
        service: 'taskvidia-api',
        database: 'connected',
        timestamp: '2026-11-27T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 503,
    description: 'Database is unreachable.',
    schema: {
      example: {
        ok: false,
        service: 'taskvidia-api',
        database: 'disconnected',
        timestamp: '2026-11-27T00:00:00.000Z',
      },
    },
  })
  async health() {
    const result = await this.healthService.check();

    if (!result.ok) {
      throw new ServiceUnavailableException(result);
    }

    return result;
  }
}

import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserQueryDto } from '../dto/users/user-query.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List registered users' })
  @ApiResponse({
    status: 200,
    description: 'Registered users with no password fields.',
    schema: {
      example: [
        {
          id: '6fbff54a-0a72-4c9d-a34c-04f30e9d6891',
          name: 'Maya Chen',
          email: 'maya@studio.co',
        },
      ],
    },
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid access token.' })
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query.q);
  }
}

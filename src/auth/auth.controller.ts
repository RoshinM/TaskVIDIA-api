import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RateLimit } from '../common/decorators/rate-limit.decorator.js';
import { RedisRateLimitGuard } from '../common/guards/redis-rate-limit.guard.js';
import type { Request } from 'express';
import { LoginDto } from '../dto/auth/login.dto.js';
import { RegisterDto } from '../dto/auth/register.dto.js';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';

const authResponseExample = {
  user: {
    id: '6fbff54a-0a72-4c9d-a34c-04f30e9d6891',
    name: 'Maya Chen',
    email: 'maya@studio.co',
  },
  accessToken: 'eyJhbGciOiJIUzI1NiJ9...',
};

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseGuards(RedisRateLimitGuard)
  @RateLimit({ prefix: 'rl:register', limit: 5, windowSeconds: 600 })
  @Public()
  @ApiOperation({ summary: 'Register a new user' })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({
    status: 201,
    description: 'User registered and access token issued.',
    schema: { example: authResponseExample },
  })
  @ApiResponse({ status: 400, description: 'Invalid registration payload.' })
  @ApiResponse({ status: 409, description: 'Email is already registered.' })
  register(@Body() input: RegisterDto) {
    return this.authService.register(input);
  }

  @Post('login')
  @UseGuards(RedisRateLimitGuard)
  @RateLimit({
    prefix: 'rl:login',
    limit: 5,
    windowSeconds: 60,
    includeEmail: true,
  })
  @HttpCode(200)
  @Public()
  @ApiOperation({ summary: 'Log in with email and password' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'User authenticated and access token issued.',
    schema: { example: authResponseExample },
  })
  @ApiResponse({ status: 400, description: 'Invalid login payload.' })
  @ApiResponse({ status: 401, description: 'Invalid email or password.' })
  login(@Body() input: LoginDto) {
    return this.authService.login(input);
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get the authenticated user' })
  @ApiResponse({
    status: 200,
    description: 'The authenticated user.',
    schema: { example: authResponseExample.user },
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid access token.' })
  me(@Req() request: Request) {
    return this.authService.me(request.user!.id);
  }
}

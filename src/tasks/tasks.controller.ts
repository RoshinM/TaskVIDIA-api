import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '@prisma/client';
import type { Request, Response } from 'express';
import { CreateTaskDto } from '../dto/tasks/create-task.dto.js';
import { TaskQueryDto } from '../dto/tasks/task-query.dto.js';
import { UpdateTaskDto } from '../dto/tasks/update-task.dto.js';
import { TasksService } from './tasks.service.js';

const taskExample = {
  id: '8d94f46d-26dd-4d85-b8d5-bdc74a83f4b2',
  title: 'Prepare launch checklist',
  description: 'Review all launch dependencies.',
  status: TaskStatus.TODO,
  priority: TaskPriority.HIGH,
  assigneeId: '6fbff54a-0a72-4c9d-a34c-04f30e9d6891',
  projectId: '2d8f4c6a-9b1e-4f40-8a2c-3e5d7f9a1b64',
  dueDate: '2026-12-31',
};

@ApiTags('Tasks')
@ApiBearerAuth('access-token')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({
    summary: 'List tasks in accessible projects',
    description:
      'Filters are combinable. Pagination is applied when page or limit is provided; otherwise all matching tasks are returned.',
  })
  @ApiQuery({ name: 'projectId', required: false })
  @ApiQuery({ name: 'assigneeId', required: false })
  @ApiQuery({ name: 'status', enum: TaskStatus, required: false })
  @ApiQuery({ name: 'priority', enum: TaskPriority, required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, minimum: 1 })
  @ApiQuery({ name: 'limit', required: false, minimum: 1, maximum: 100 })
  @ApiResponse({
    status: 200,
    description:
      'Tasks with X-Total-Count, X-Page, X-Limit, and X-Total-Pages headers.',
    schema: { example: [taskExample] },
  })
  findAll(
    @Query() query: TaskQueryDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.tasksService
      .findAll(query, request.user!.id)
      .then((result) => {
        response.setHeader('X-Total-Count', String(result.total));
        response.setHeader('X-Page', String(result.page));
        response.setHeader('X-Limit', String(result.limit));
        response.setHeader('X-Total-Pages', String(result.totalPages));
        return result.tasks;
      });
  }

  @Post()
  @ApiOperation({ summary: 'Create a task in an accessible project' })
  @ApiBody({ type: CreateTaskDto })
  @ApiResponse({
    status: 201,
    description: 'Task created.',
    schema: { example: taskExample },
  })
  @ApiResponse({ status: 403, description: 'Only project members can create tasks.' })
  create(@Body() input: CreateTaskDto, @Req() request: Request) {
    return this.tasksService.create(input, request.user!.id);
  }

  @Get(':taskId')
  @ApiOperation({ summary: 'Get an accessible task' })
  @ApiParam({ name: 'taskId', description: 'Task UUID' })
  @ApiResponse({
    status: 200,
    description: 'Task found.',
    schema: { example: taskExample },
  })
  @ApiResponse({ status: 404, description: 'Task not found or inaccessible.' })
  findOne(@Param('taskId') taskId: string, @Req() request: Request) {
    return this.tasksService.findOne(taskId, request.user!.id);
  }

  @Patch(':taskId')
  @ApiOperation({
    summary: 'Update a task',
    description:
      'Allowed for the task creator, assignee, or project creator.',
  })
  @ApiParam({ name: 'taskId', description: 'Task UUID' })
  @ApiBody({ type: UpdateTaskDto })
  @ApiResponse({
    status: 200,
    description: 'Task updated.',
    schema: { example: taskExample },
  })
  @ApiResponse({
    status: 403,
    description: 'Only the task creator, assignee, or project creator can modify it.',
  })
  update(
    @Param('taskId') taskId: string,
    @Body() input: UpdateTaskDto,
    @Req() request: Request,
  ) {
    return this.tasksService.update(taskId, request.user!.id, input);
  }

  @Delete(':taskId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a task' })
  @ApiParam({ name: 'taskId', description: 'Task UUID' })
  @ApiResponse({ status: 204, description: 'Task deleted.' })
  @ApiResponse({
    status: 403,
    description: 'Only the task creator, assignee, or project creator can delete it.',
  })
  remove(@Param('taskId') taskId: string, @Req() request: Request) {
    return this.tasksService.remove(taskId, request.user!.id);
  }
}

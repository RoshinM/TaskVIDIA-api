import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CreateProjectDto } from '../dto/projects/create-project.dto.js';
import { ProjectMembersDto } from '../dto/projects/project-members.dto.js';
import { UpdateProjectDto } from '../dto/projects/update-project.dto.js';
import { ProjectsService } from './projects.service.js';

const projectExample = {
  id: '6fbff54a-0a72-4c9d-a34c-04f30e9d6891',
  name: 'Website refresh',
  description: 'A clearer, more considered home.',
  createdById: 'c1f1a5b2-1d4e-4c6a-9a0f-7b6f8c2d3e11',
  memberIds: ['c1f1a5b2-1d4e-4c6a-9a0f-7b6f8c2d3e11'],
};

@ApiTags('Projects')
@ApiBearerAuth('access-token')
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'List projects the current user can access' })
  @ApiResponse({
    status: 200,
    description: 'Projects created by or shared with the current user.',
    schema: { example: [projectExample] },
  })
  findAll(@Req() request: Request) {
    return this.projectsService.findAll(request.user!.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a project' })
  @ApiBody({ type: CreateProjectDto })
  @ApiResponse({
    status: 201,
    description: 'Project created with the current user as creator/member.',
    schema: { example: projectExample },
  })
  create(@Body() input: CreateProjectDto, @Req() request: Request) {
    return this.projectsService.create(input, request.user!.id);
  }

  @Get(':projectId')
  @ApiOperation({ summary: 'Get a project the current user can access' })
  @ApiParam({ name: 'projectId', description: 'Project UUID' })
  @ApiResponse({
    status: 200,
    description: 'The requested project.',
    schema: { example: projectExample },
  })
  @ApiResponse({ status: 404, description: 'Project not found or inaccessible.' })
  findOne(
    @Param('projectId') projectId: string,
    @Req() request: Request,
  ) {
    return this.projectsService.findOne(projectId, request.user!.id);
  }

  @Patch(':projectId')
  @ApiOperation({ summary: 'Update project name and description as its creator' })
  @ApiParam({ name: 'projectId', description: 'Project UUID' })
  @ApiBody({ type: UpdateProjectDto })
  @ApiResponse({
    status: 200,
    description: 'Project updated.',
    schema: { example: projectExample },
  })
  @ApiResponse({ status: 403, description: 'Only the creator can update.' })
  @ApiResponse({ status: 404, description: 'Project not found.' })
  update(
    @Param('projectId') projectId: string,
    @Body() input: UpdateProjectDto,
    @Req() request: Request,
  ) {
    return this.projectsService.update(projectId, request.user!.id, input);
  }

  @Delete(':projectId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a project as its creator' })
  @ApiParam({ name: 'projectId', description: 'Project UUID' })
  @ApiResponse({ status: 204, description: 'Project deleted.' })
  @ApiResponse({ status: 403, description: 'Only the creator can delete.' })
  @ApiResponse({ status: 404, description: 'Project not found.' })
  remove(
    @Param('projectId') projectId: string,
    @Req() request: Request,
  ) {
    return this.projectsService.remove(projectId, request.user!.id);
  }

  @Put(':projectId/members')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Bulk replace project members except the creator',
  })
  @ApiParam({ name: 'projectId', description: 'Project UUID' })
  @ApiBody({ type: ProjectMembersDto })
  @ApiResponse({
    status: 200,
    description: 'Project with replaced members.',
    schema: { example: projectExample },
  })
  @ApiResponse({ status: 403, description: 'Only the creator can manage members.' })
  setMembers(
    @Param('projectId') projectId: string,
    @Body() input: ProjectMembersDto,
    @Req() request: Request,
  ) {
    return this.projectsService.setMembers(projectId, request.user!.id, input);
  }

  @Post(':projectId/members')
  @ApiOperation({ summary: 'Add members to a project as its creator' })
  @ApiParam({ name: 'projectId', description: 'Project UUID' })
  @ApiBody({ type: ProjectMembersDto })
  @ApiResponse({
    status: 201,
    description: 'Project with updated members.',
    schema: { example: projectExample },
  })
  @ApiResponse({ status: 403, description: 'Only the creator can manage members.' })
  addMembers(
    @Param('projectId') projectId: string,
    @Body() input: ProjectMembersDto,
    @Req() request: Request,
  ) {
    return this.projectsService.addMembers(projectId, request.user!.id, input);
  }

  @Delete(':projectId/members/:userId')
  @ApiOperation({ summary: 'Remove a project member as its creator' })
  @ApiParam({ name: 'projectId', description: 'Project UUID' })
  @ApiParam({ name: 'userId', description: 'User UUID' })
  @ApiResponse({
    status: 200,
    description: 'Project with updated members.',
    schema: { example: projectExample },
  })
  @ApiResponse({ status: 403, description: 'Only the creator can manage members.' })
  removeMember(
    @Param('projectId') projectId: string,
    @Param('userId') userId: string,
    @Req() request: Request,
  ) {
    return this.projectsService.removeMember(
      projectId,
      request.user!.id,
      userId,
    );
  }
}

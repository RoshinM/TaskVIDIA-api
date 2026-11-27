import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateProjectDto } from './create-project.dto.js';

export class UpdateProjectDto extends PartialType(
  OmitType(CreateProjectDto, ['memberIds'] as const), // disallowing relations update, keeping edits about the project itself only
) {}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateTaskDto {
  @ApiProperty({ example: 'Prepare launch checklist' })
  @IsString()
  @MinLength(1)
  @Matches(/\S/)
  @MaxLength(191)
  title!: string;

  @ApiPropertyOptional({ example: 'Review all launch dependencies.' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ enum: TaskStatus, example: TaskStatus.TODO })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskPriority, example: TaskPriority.MEDIUM })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiProperty({ example: '6fbff54a-0a72-4c9d-a34c-04f30e9d6891' })
  @IsUUID()
  assigneeId!: string;

  @ApiProperty({ example: '2d8f4c6a-9b1e-4f40-8a2c-3e5d7f9a1b64' })
  @IsUUID()
  projectId!: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dueDate?: string;
}

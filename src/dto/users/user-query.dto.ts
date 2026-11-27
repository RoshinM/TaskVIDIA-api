import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UserQueryDto {
  @ApiPropertyOptional({
    example: 'maya',
    description: 'Case-insensitive name or email search.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  q?: string;
}

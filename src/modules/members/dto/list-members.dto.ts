import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ListMembersQueryDto {
  @ApiProperty({ required: false, enum: ['active', 'expired', 'suspended'] })
  @IsOptional()
  @IsEnum(['active', 'expired', 'suspended'])
  status?: 'active' | 'expired' | 'suspended';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ required: false, default: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

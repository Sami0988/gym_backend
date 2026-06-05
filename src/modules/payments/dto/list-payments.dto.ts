import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ListPaymentsQueryDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiProperty({ required: false, enum: ['cash', 'cbe', 'telebirr'] })
  @IsOptional()
  @IsEnum(['cash', 'cbe', 'telebirr'])
  method?: 'cash' | 'cbe' | 'telebirr';

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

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

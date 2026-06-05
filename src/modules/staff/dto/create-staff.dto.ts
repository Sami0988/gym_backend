import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateStaffDto {
  @ApiProperty()
  @IsString()
  @MaxLength(150)
  fullName!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(30)
  phone!: string;

  @ApiProperty({ enum: ['receptionist', 'cleaner', 'security'] })
  @IsEnum(['receptionist', 'cleaner', 'security'])
  role!: 'receptionist' | 'cleaner' | 'security';

  @ApiProperty({ example: 5000 })
  @IsNumber()
  @IsPositive()
  salary!: number;

  @ApiProperty({ example: '2026-01-15' })
  @IsDateString()
  joinDate!: string;
}

import { IsInt, IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RecordSalaryDto {
  @ApiProperty()
  @IsNumber()
  @IsPositive()
  amount!: number;

  @ApiProperty({ minimum: 1, maximum: 12 })
  @IsInt()
  month!: number;

  @ApiProperty({ minimum: 2000 })
  @IsInt()
  year!: number;
}

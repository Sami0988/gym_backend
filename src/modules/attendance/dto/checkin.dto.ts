import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CheckinDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  qrCode?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiProperty({ enum: ['qr', 'manual'], default: 'manual' })
  @IsEnum(['qr', 'manual'])
  method!: 'qr' | 'manual';
}

import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendNotificationDto {
  @ApiProperty()
  @IsString()
  @MaxLength(200)
  title!: string;

  @ApiProperty()
  @IsString()
  message!: string;

  @ApiProperty({ enum: ['expiry', 'payment', 'birthday', 'announcement'] })
  @IsEnum(['expiry', 'payment', 'birthday', 'announcement'])
  type!: 'expiry' | 'payment' | 'birthday' | 'announcement';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  targetId?: string;
}

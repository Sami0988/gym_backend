import { IsString, IsUUID, Length } from 'class-validator';

export class RecoveryCodeDto {
  @IsUUID()
  userId!: string;

  @IsString()
  @Length(8, 32)
  code!: string;
}

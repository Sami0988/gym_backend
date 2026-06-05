import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePaymentDto {
  @ApiProperty()
  @IsUUID()
  memberId!: string;

  @ApiProperty()
  @IsUUID()
  membershipPlanId!: string;

  @ApiProperty({ example: '1500.00' })
  @IsString()
  amount!: string;

  @ApiProperty({ enum: ['cash', 'cbe', 'telebirr'] })
  @IsEnum(['cash', 'cbe', 'telebirr'])
  paymentMethod!: 'cash' | 'cbe' | 'telebirr';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

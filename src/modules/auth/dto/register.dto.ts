import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongP@ssw0rd', minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({
    enum: ['admin', 'receptionist', 'staff', 'member'],
    example: 'member',
  })
  @IsEnum(['admin', 'receptionist', 'staff', 'member'] as const)
  role!: 'admin' | 'receptionist' | 'staff' | 'member';
}

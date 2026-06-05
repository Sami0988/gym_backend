import { Module } from '@nestjs/common';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { StaffRepository } from './staff.repository';
import { StaffAttendanceRepository } from './staff-attendance.repository';
import { SalaryRepository } from './salary.repository';
import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../../common/storage/storage.module';

@Module({
  imports: [AuthModule, StorageModule],
  controllers: [StaffController],
  providers: [
    StaffService,
    StaffRepository,
    StaffAttendanceRepository,
    SalaryRepository,
  ],
  exports: [
    StaffService,
    StaffRepository,
    StaffAttendanceRepository,
    SalaryRepository,
  ],
})
export class StaffModule {}

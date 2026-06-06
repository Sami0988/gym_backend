import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { AuthModule } from '../auth/auth.module';
import { MembersModule } from '../members/members.module';

@Module({
  imports: [AuthModule, MembersModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}

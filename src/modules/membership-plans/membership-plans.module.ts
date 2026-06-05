import { Module } from '@nestjs/common';
import { MembershipPlansController } from './membership-plans.controller';
import { MembershipPlansService } from './membership-plans.service';
import { MembershipPlansRepository } from './membership-plans.repository';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [MembershipPlansController],
  providers: [MembershipPlansService, MembershipPlansRepository],
  exports: [MembershipPlansService, MembershipPlansRepository],
})
export class MembershipPlansModule {}

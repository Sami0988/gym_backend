import { Module } from '@nestjs/common';
import { MembersController } from './members.controller';
import { MembersService } from './members.service';
import { MembersRepository } from './members.repository';
import { MembershipPlansRepository } from '../membership-plans/membership-plans.repository';
import { QrService } from './qr.service';
import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../../common/storage/storage.module';

@Module({
  imports: [AuthModule, StorageModule],
  controllers: [MembersController],
  providers: [
    MembersService,
    MembersRepository,
    MembershipPlansRepository,
    QrService,
  ],
  exports: [MembersService, MembersRepository, QrService],
})
export class MembersModule {}

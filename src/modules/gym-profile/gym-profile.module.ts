import { Module } from '@nestjs/common';
import { GymProfileController } from './gym-profile.controller';
import { GymProfileService } from './gym-profile.service';
import { GymProfileRepository } from './gym-profile.repository';
import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../../common/storage/storage.module';

@Module({
  imports: [AuthModule, StorageModule],
  controllers: [GymProfileController],
  providers: [GymProfileService, GymProfileRepository],
  exports: [GymProfileService, GymProfileRepository],
})
export class GymProfileModule {}

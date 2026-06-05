import { BadRequestException, Injectable } from '@nestjs/common';
import { GymProfileRepository } from './gym-profile.repository';
import { UpdateGymProfileDto } from './dto/update-gym-profile.dto';
import { GymProfile } from '../../database/schema/gym-profile.schema';
import { StorageService } from '../../common/storage/storage.service';

@Injectable()
export class GymProfileService {
  constructor(
    private readonly gymProfileRepository: GymProfileRepository,
    private readonly storageService: StorageService,
  ) {}

  async getProfile(): Promise<GymProfile> {
    return this.gymProfileRepository.ensureExists();
  }

  async updateProfile(dto: UpdateGymProfileDto): Promise<GymProfile> {
    return this.gymProfileRepository.update({
      name: dto.name,
      address: dto.address ?? null,
      phone: dto.phone ?? null,
      email: dto.email ?? null,
      openTime: dto.openTime ?? null,
      closeTime: dto.closeTime ?? null,
      language: dto.language ?? 'en',
    });
  }

  async uploadLogo(file: Express.Multer.File | undefined): Promise<GymProfile> {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    if (!this.storageService.isConfigured()) {
      throw new BadRequestException('Cloudinary is not configured');
    }
    const result = await this.storageService.uploadImage(file, {
      folder: 'gym-system/logo',
    });
    return this.gymProfileRepository.update({ logoUrl: result.secure_url });
  }
}

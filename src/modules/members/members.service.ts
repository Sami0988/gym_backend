import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { MembersRepository, ListMembersFilters } from './members.repository';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { Member } from '../../database/schema/members.schema';
import { MembershipPlansRepository } from '../membership-plans/membership-plans.repository';
import { StorageService } from '../../common/storage/storage.service';
import { QrService } from './qr.service';

@Injectable()
export class MembersService {
  constructor(
    private readonly membersRepository: MembersRepository,
    private readonly plansRepository: MembershipPlansRepository,
    private readonly storageService: StorageService,
    private readonly qrService: QrService,
  ) {}

  async createMember(dto: CreateMemberDto, userId?: string): Promise<Member> {
    const plan = await this.plansRepository.findById(dto.membershipPlanId);
    if (!plan || !plan.isActive) {
      throw new NotFoundException('Membership plan not found or inactive');
    }
    const joinDate = new Date();
    const expiry = new Date(joinDate);
    expiry.setDate(expiry.getDate() + parseInt(plan.durationDays, 10));
    const tempId = randomUUID();
    const qrCode = this.qrService.sign(tempId);
    const member = await this.membersRepository.create({
      id: tempId,
      userId: userId ?? null,
      fullName: dto.fullName,
      phone: dto.phone,
      email: dto.email?.toLowerCase() ?? null,
      gender: dto.gender ?? null,
      dateOfBirth: dto.dateOfBirth ?? null,
      membershipPlanId: dto.membershipPlanId,
      emergencyContact: dto.emergencyContact ?? null,
      emergencyPhone: dto.emergencyPhone ?? null,
      qrCode,
      joinDate: joinDate.toISOString().slice(0, 10),
      expiryDate: expiry.toISOString().slice(0, 10),
      status: 'active',
    });
    return member;
  }

  async getAll(filters: ListMembersFilters) {
    return this.membersRepository.findAll(filters);
  }

  async getById(id: string): Promise<Member> {
    const member = await this.membersRepository.findById(id);
    if (!member) throw new NotFoundException('Member not found');
    return member;
  }

  async updateMember(id: string, dto: UpdateMemberDto): Promise<Member> {
    await this.getById(id);
    return this.membersRepository.update(id, {
      ...(dto.fullName !== undefined && { fullName: dto.fullName }),
      ...(dto.phone !== undefined && { phone: dto.phone }),
      ...(dto.email !== undefined && {
        email: dto.email ? dto.email.toLowerCase() : null,
      }),
      ...(dto.gender !== undefined && { gender: dto.gender ?? null }),
      ...(dto.dateOfBirth !== undefined && {
        dateOfBirth: dto.dateOfBirth ?? null,
      }),
      ...(dto.membershipPlanId !== undefined && {
        membershipPlanId: dto.membershipPlanId,
      }),
      ...(dto.emergencyContact !== undefined && {
        emergencyContact: dto.emergencyContact,
      }),
      ...(dto.emergencyPhone !== undefined && {
        emergencyPhone: dto.emergencyPhone,
      }),
    });
  }

  async deactivateMember(id: string): Promise<Member> {
    await this.getById(id);
    return this.membersRepository.softDelete(id);
  }

  generateQrCode(memberId: string): string {
    return this.qrService.sign(memberId);
  }

  verifyQrCode(qrCode: string): { memberId: string } | null {
    return this.qrService.verify(qrCode);
  }

  async checkMembershipStatus(memberId: string): Promise<'active' | 'expired'> {
    const member = await this.getById(memberId);
    if (!member.expiryDate) return 'expired';
    const expiry = new Date(member.expiryDate);
    return expiry >= new Date() ? 'active' : 'expired';
  }

  async getQrCodeForMember(id: string): Promise<{ qrCode: string }> {
    const member = await this.getById(id);
    return { qrCode: member.qrCode };
  }

  async uploadPhoto(
    id: string,
    file: Express.Multer.File | undefined,
  ): Promise<Member> {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    if (!this.storageService.isConfigured()) {
      throw new BadRequestException('Cloudinary is not configured');
    }
    const member = await this.getById(id);
    const result = await this.storageService.uploadImage(file, {
      folder: 'gym-system/members',
      publicId: member.id,
      transformation: [
        { width: 600, height: 600, crop: 'fill', gravity: 'face' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });
    return this.membersRepository.update(id, { photoUrl: result.secure_url });
  }
}

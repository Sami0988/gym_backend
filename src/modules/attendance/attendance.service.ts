import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AttendanceRepository } from './attendance.repository';
import { CheckinDto } from './dto/checkin.dto';
import { MembersRepository } from '../members/members.repository';
import { QrService } from '../members/qr.service';
import { Attendance } from '../../database/schema/attendance.schema';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly attendanceRepository: AttendanceRepository,
    private readonly membersRepository: MembersRepository,
    private readonly qrService: QrService,
  ) {}

  async checkIn(dto: CheckinDto): Promise<Attendance> {
    let memberId = dto.memberId;
    if (dto.qrCode) {
      const verified = this.qrService.verify(dto.qrCode);
      if (!verified) {
        throw new NotFoundException('Invalid or tampered QR code');
      }
      const member = await this.membersRepository.findById(verified.memberId);
      if (!member || member.qrCode !== dto.qrCode) {
        throw new NotFoundException('Invalid QR code');
      }
      memberId = member.id;
    }
    if (!memberId) {
      throw new BadRequestException('memberId or qrCode is required');
    }
    const member = await this.membersRepository.findById(memberId);
    if (!member) throw new NotFoundException('Member not found');
    if (member.status === 'suspended') {
      throw new BadRequestException('Member is suspended');
    }
    if (member.expiryDate) {
      const expiry = new Date(member.expiryDate);
      if (expiry < new Date()) {
        throw new BadRequestException('Membership expired');
      }
    }
    const existing =
      await this.attendanceRepository.findTodayByMember(memberId);
    if (existing) {
      throw new BadRequestException('Member already checked in today');
    }
    return this.attendanceRepository.create({
      memberId,
      method: dto.method,
    });
  }

  async checkOut(memberId: string): Promise<Attendance> {
    const today = await this.attendanceRepository.findTodayByMember(memberId);
    if (!today) {
      throw new NotFoundException('No active check-in found for today');
    }
    if (today.checkOutTime) {
      throw new BadRequestException('Member already checked out');
    }
    return this.attendanceRepository.checkout(today.id);
  }

  async getTodayAttendance() {
    return this.attendanceRepository.findAll({
      page: 1,
      limit: 200,
      date: new Date(),
    });
  }

  async getCurrentlyInside() {
    return this.attendanceRepository.getCurrentlyInside();
  }

  async getByMember(memberId: string) {
    return this.attendanceRepository.getByMember(memberId);
  }
}

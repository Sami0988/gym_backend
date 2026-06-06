import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StaffRepository, ListStaffFilters } from './staff.repository';
import { StaffAttendanceRepository } from './staff-attendance.repository';
import { SalaryRepository } from './salary.repository';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { Staff } from '../../database/schema/staff.schema';
import { StaffAttendance } from '../../database/schema/staff-attendance.schema';
import { Salary } from '../../database/schema/salary.schema';
import { StorageService } from '../../common/storage/storage.service';
import { PaginatedResponse, paginated } from '../../common/dto/pagination.dto';

@Injectable()
export class StaffService {
  constructor(
    private readonly staffRepository: StaffRepository,
    private readonly staffAttendanceRepository: StaffAttendanceRepository,
    private readonly salaryRepository: SalaryRepository,
    private readonly storageService: StorageService,
  ) {}

  async createStaff(dto: CreateStaffDto, userId?: string): Promise<Staff> {
    return this.staffRepository.create({
      userId: userId ?? null,
      fullName: dto.fullName,
      phone: dto.phone,
      role: dto.role,
      salary: String(dto.salary),
      joinDate: dto.joinDate,
      isActive: true,
    });
  }

  async getAll(filters: ListStaffFilters) {
    return this.staffRepository.findAll(filters);
  }

  async getById(id: string): Promise<Staff> {
    const row = await this.staffRepository.findById(id);
    if (!row) throw new NotFoundException('Staff not found');
    return row;
  }

  async updateStaff(id: string, dto: UpdateStaffDto): Promise<Staff> {
    await this.getById(id);
    return this.staffRepository.update(id, {
      ...(dto.fullName !== undefined && { fullName: dto.fullName }),
      ...(dto.phone !== undefined && { phone: dto.phone }),
      ...(dto.role !== undefined && { role: dto.role }),
      ...(dto.salary !== undefined && { salary: String(dto.salary) }),
      ...(dto.joinDate !== undefined && { joinDate: dto.joinDate }),
    });
  }

  async deactivateStaff(id: string): Promise<Staff> {
    await this.getById(id);
    return this.staffRepository.softDelete(id);
  }

  async checkIn(staffId: string): Promise<StaffAttendance> {
    await this.getById(staffId);
    const existing =
      await this.staffAttendanceRepository.findTodayByStaff(staffId);
    if (existing) {
      throw new BadRequestException('Staff already checked in today');
    }
    return this.staffAttendanceRepository.create({ staffId });
  }

  async checkOut(staffId: string): Promise<StaffAttendance> {
    await this.getById(staffId);
    const today =
      await this.staffAttendanceRepository.findTodayByStaff(staffId);
    if (!today) {
      throw new NotFoundException('No active check-in for today');
    }
    if (today.checkOutTime) {
      throw new BadRequestException('Staff already checked out');
    }
    return this.staffAttendanceRepository.checkout(today.id);
  }

  async recordSalary(
    staffId: string,
    amount: number,
    month: number,
    year: number,
  ): Promise<Salary> {
    await this.getById(staffId);
    return this.salaryRepository.create({
      staffId,
      amount: String(amount),
      month,
      year,
    });
  }

  async getSalaryHistory(
    staffId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<Salary>> {
    await this.getById(staffId);
    const { rows, total } = await this.salaryRepository.findByStaff(staffId, {
      page,
      limit,
    });
    return paginated(rows, total, page, limit);
  }

  async uploadPhoto(
    id: string,
    file: Express.Multer.File | undefined,
  ): Promise<Staff> {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    if (!this.storageService.isConfigured()) {
      throw new BadRequestException('Cloudinary is not configured');
    }
    const staff = await this.getById(id);
    const result = await this.storageService.uploadImage(file, {
      folder: 'gym-system/staff',
      publicId: staff.id,
      transformation: [
        { width: 600, height: 600, crop: 'fill', gravity: 'face' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });
    return this.staffRepository.update(id, { photoUrl: result.secure_url });
  }
}

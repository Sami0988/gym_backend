import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gte, isNull, lte } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  staffAttendance,
  NewStaffAttendance,
  StaffAttendance,
} from '../../database/schema/staff-attendance.schema';

@Injectable()
export class StaffAttendanceRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewStaffAttendance): Promise<StaffAttendance> {
    const [row] = await this.db
      .insert(staffAttendance)
      .values(data)
      .returning();
    return row;
  }

  async checkout(id: string): Promise<StaffAttendance> {
    const [row] = await this.db
      .update(staffAttendance)
      .set({ checkOutTime: new Date() })
      .where(and(eq(staffAttendance.id, id), isNull(staffAttendance.deletedAt)))
      .returning();
    return row;
  }

  async findTodayByStaff(
    staffId: string,
  ): Promise<StaffAttendance | undefined> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const [row] = await this.db
      .select()
      .from(staffAttendance)
      .where(
        and(
          eq(staffAttendance.staffId, staffId),
          isNull(staffAttendance.deletedAt),
          gte(staffAttendance.checkInTime, start),
          lte(staffAttendance.checkInTime, end),
        ),
      )
      .limit(1);
    return row;
  }

  async findAll(filters: { staffId?: string; date?: Date }) {
    const where = [isNull(staffAttendance.deletedAt)] as Parameters<typeof and>;
    if (filters.staffId) {
      where.push(eq(staffAttendance.staffId, filters.staffId));
    }
    if (filters.date) {
      const start = new Date(filters.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(filters.date);
      end.setHours(23, 59, 59, 999);
      where.push(gte(staffAttendance.checkInTime, start));
      where.push(lte(staffAttendance.checkInTime, end));
    }
    return this.db
      .select()
      .from(staffAttendance)
      .where(and(...where));
  }
}

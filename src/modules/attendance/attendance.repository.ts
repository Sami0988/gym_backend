import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gte, isNull, lte, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  attendance,
  NewAttendance,
  Attendance,
} from '../../database/schema/attendance.schema';

export interface ListAttendanceFilters {
  memberId?: string;
  date?: Date;
  page: number;
  limit: number;
}

@Injectable()
export class AttendanceRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewAttendance): Promise<Attendance> {
    const [row] = await this.db.insert(attendance).values(data).returning();
    return row;
  }

  async checkout(id: string): Promise<Attendance> {
    const [row] = await this.db
      .update(attendance)
      .set({ checkOutTime: new Date() })
      .where(and(eq(attendance.id, id), isNull(attendance.deletedAt)))
      .returning();
    return row;
  }

  async findTodayByMember(memberId: string): Promise<Attendance | undefined> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const [row] = await this.db
      .select()
      .from(attendance)
      .where(
        and(
          eq(attendance.memberId, memberId),
          isNull(attendance.deletedAt),
          gte(attendance.checkInTime, start),
          lte(attendance.checkInTime, end),
        ),
      )
      .limit(1);
    return row;
  }

  async findAll(filters: ListAttendanceFilters) {
    const where = [isNull(attendance.deletedAt)] as Parameters<typeof and>;
    if (filters.memberId) where.push(eq(attendance.memberId, filters.memberId));
    if (filters.date) {
      const start = new Date(filters.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(filters.date);
      end.setHours(23, 59, 59, 999);
      where.push(gte(attendance.checkInTime, start));
      where.push(lte(attendance.checkInTime, end));
    }
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(attendance)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(attendance)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findCurrentlyInside(filters: { page: number; limit: number }) {
    const where = [
      isNull(attendance.checkOutTime),
      isNull(attendance.deletedAt),
    ] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(attendance)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(attendance)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findByMember(
    memberId: string,
    filters: { page: number; limit: number },
  ) {
    const where = [
      eq(attendance.memberId, memberId),
      isNull(attendance.deletedAt),
    ] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(attendance)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(attendance)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }
}

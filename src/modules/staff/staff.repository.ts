import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import { staff, NewStaff, Staff } from '../../database/schema/staff.schema';

export interface ListStaffFilters {
  role?: 'receptionist' | 'cleaner' | 'security';
  isActive?: boolean;
  page: number;
  limit: number;
}

@Injectable()
export class StaffRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewStaff): Promise<Staff> {
    const [row] = await this.db.insert(staff).values(data).returning();
    return row;
  }

  async findAll(filters: ListStaffFilters) {
    const where = [isNull(staff.deletedAt)] as Parameters<typeof and>;
    if (filters.role) where.push(eq(staff.role, filters.role));
    if (filters.isActive !== undefined) {
      where.push(eq(staff.isActive, filters.isActive));
    }
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(staff)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(staff)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findById(id: string): Promise<Staff | undefined> {
    const [row] = await this.db
      .select()
      .from(staff)
      .where(and(eq(staff.id, id), isNull(staff.deletedAt)))
      .limit(1);
    return row;
  }

  async update(id: string, data: Partial<NewStaff>): Promise<Staff> {
    const [row] = await this.db
      .update(staff)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(staff.id, id), isNull(staff.deletedAt)))
      .returning();
    return row;
  }

  async softDelete(id: string): Promise<Staff> {
    const [row] = await this.db
      .update(staff)
      .set({ isActive: false, deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(staff.id, id), isNull(staff.deletedAt)))
      .returning();
    return row;
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import { salary, NewSalary, Salary } from '../../database/schema/salary.schema';

@Injectable()
export class SalaryRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewSalary): Promise<Salary> {
    const [row] = await this.db.insert(salary).values(data).returning();
    return row;
  }

  async findByStaff(staffId: string, filters: { page: number; limit: number }) {
    const where = [
      eq(salary.staffId, staffId),
      isNull(salary.deletedAt),
    ] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(salary)
      .where(and(...where))
      .orderBy(sql`${salary.paidAt} desc`)
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(salary)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findByMonth(month: number, year: number): Promise<Salary[]> {
    return this.db
      .select()
      .from(salary)
      .where(
        and(
          eq(salary.month, month),
          eq(salary.year, year),
          isNull(salary.deletedAt),
        ),
      );
  }
}

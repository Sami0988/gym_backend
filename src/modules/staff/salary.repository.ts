import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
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

  async findByStaff(staffId: string): Promise<Salary[]> {
    return this.db
      .select()
      .from(salary)
      .where(and(eq(salary.staffId, staffId), isNull(salary.deletedAt)));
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

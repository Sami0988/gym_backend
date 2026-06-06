import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gte, isNull, lte, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  payments,
  NewPayment,
  Payment,
} from '../../database/schema/payments.schema';

export interface ListPaymentsFilters {
  memberId?: string;
  method?: 'cash' | 'cbe' | 'telebirr';
  startDate?: Date;
  endDate?: Date;
  page: number;
  limit: number;
}

@Injectable()
export class PaymentsRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewPayment): Promise<Payment> {
    const [payment] = await this.db.insert(payments).values(data).returning();
    return payment;
  }

  async findAll(filters: ListPaymentsFilters) {
    const where = [isNull(payments.deletedAt)] as Parameters<typeof and>;
    if (filters.memberId) where.push(eq(payments.memberId, filters.memberId));
    if (filters.method) where.push(eq(payments.paymentMethod, filters.method));
    if (filters.startDate) where.push(gte(payments.paidAt, filters.startDate));
    if (filters.endDate) where.push(lte(payments.paidAt, filters.endDate));
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(payments)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(payments)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findById(id: string): Promise<Payment | undefined> {
    const [payment] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), isNull(payments.deletedAt)))
      .limit(1);
    return payment;
  }

  async findByMember(
    memberId: string,
    filters: { page: number; limit: number },
  ) {
    const where = [
      eq(payments.memberId, memberId),
      isNull(payments.deletedAt),
    ] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(payments)
      .where(and(...where))
      .orderBy(sql`${payments.paidAt} desc`)
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(payments)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async getDailyRevenue(date: Date): Promise<number> {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    const result = await this.db
      .select({
        total: sql<string>`coalesce(sum(${payments.amount}::numeric), 0)::text`,
      })
      .from(payments)
      .where(
        and(
          isNull(payments.deletedAt),
          gte(payments.paidAt, start),
          lte(payments.paidAt, end),
        ),
      );
    return Number(result[0]?.total ?? 0);
  }

  async getMonthlyRevenue(month: number, year: number): Promise<number> {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    const result = await this.db
      .select({
        total: sql<string>`coalesce(sum(${payments.amount}::numeric), 0)::text`,
      })
      .from(payments)
      .where(
        and(
          isNull(payments.deletedAt),
          gte(payments.paidAt, start),
          lte(payments.paidAt, end),
        ),
      );
    return Number(result[0]?.total ?? 0);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import { members, Member } from '../../database/schema/members.schema';
import { payments } from '../../database/schema/payments.schema';
import { attendance } from '../../database/schema/attendance.schema';
import { PaginatedResponse, paginated } from '../../common/dto/pagination.dto';
import { MembersRepository } from '../members/members.repository';

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DATABASE_TOKEN) private readonly db: AppDatabase,
    private readonly membersRepository: MembersRepository,
  ) {}

  async getTotalActiveMembers(): Promise<number> {
    const result = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(members)
      .where(eq(members.status, 'active'));
    return result[0]?.count ?? 0;
  }

  async getExpiringSoon(
    days: number,
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<Member>> {
    const { rows, total } = await this.membersRepository.getExpiringSoon(days, {
      page,
      limit,
    });
    return paginated(rows, total, page, limit);
  }

  async getRevenueComparison(month: number, year: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    const prevStart = new Date(year, month - 2, 1);
    const prevEnd = new Date(year, month - 1, 0, 23, 59, 59, 999);
    const current = await this.db
      .select({
        total: sql<string>`coalesce(sum(${payments.amount}::numeric), 0)::text`,
      })
      .from(payments)
      .where(
        sql`${payments.paidAt} >= ${start} and ${payments.paidAt} <= ${end}`,
      );
    const previous = await this.db
      .select({
        total: sql<string>`coalesce(sum(${payments.amount}::numeric), 0)::text`,
      })
      .from(payments)
      .where(
        sql`${payments.paidAt} >= ${prevStart} and ${payments.paidAt} <= ${prevEnd}`,
      );
    return {
      currentMonth: Number(current[0]?.total ?? 0),
      previousMonth: Number(previous[0]?.total ?? 0),
    };
  }

  async getMostPopularPlan() {
    const rows = await this.db
      .select({
        planId: payments.membershipPlanId,
        count: sql<number>`count(*)::int`,
      })
      .from(payments)
      .groupBy(payments.membershipPlanId)
      .orderBy(sql`count desc`)
      .limit(1);
    return rows[0] ?? null;
  }

  async getAttendanceTrends(
    startDate: Date,
    endDate: Date,
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<{ day: string; count: number }>> {
    const offset = (page - 1) * limit;
    const baseQuery = this.db
      .select({
        day: sql<string>`date_trunc('day', ${attendance.checkInTime})::date::text`,
        count: sql<number>`count(*)::int`,
      })
      .from(attendance)
      .where(
        sql`${attendance.checkInTime} >= ${startDate} and ${attendance.checkInTime} <= ${endDate}`,
      )
      .groupBy(sql`date_trunc('day', ${attendance.checkInTime})`);
    const rows = await baseQuery.limit(limit).offset(offset);
    const countRows = await this.db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(attendance)
      .where(
        sql`${attendance.checkInTime} >= ${startDate} and ${attendance.checkInTime} <= ${endDate}`,
      )
      .groupBy(sql`date_trunc('day', ${attendance.checkInTime})`);
    const total = countRows.length;
    return paginated(rows, total, page, limit);
  }

  async exportMembersCsv(): Promise<string> {
    const rows = await this.db
      .select({
        id: members.id,
        fullName: members.fullName,
        phone: members.phone,
        email: members.email,
        gender: members.gender,
        dateOfBirth: members.dateOfBirth,
        status: members.status,
        joinDate: members.joinDate,
        expiryDate: members.expiryDate,
      })
      .from(members);
    const header =
      'id,fullName,phone,email,gender,dateOfBirth,status,joinDate,expiryDate\n';
    const body = rows
      .map((r) =>
        [
          r.id,
          r.fullName,
          r.phone,
          r.email ?? '',
          r.gender ?? '',
          r.dateOfBirth ?? '',
          r.status,
          r.joinDate,
          r.expiryDate ?? '',
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');
    return header + body;
  }

  async exportPaymentsCsv(): Promise<string> {
    const rows = await this.db
      .select({
        id: payments.id,
        memberId: payments.memberId,
        amount: payments.amount,
        method: payments.paymentMethod,
        receipt: payments.receiptNumber,
        paidAt: payments.paidAt,
      })
      .from(payments);
    const header = 'id,memberId,amount,method,receipt,paidAt\n';
    const body = rows
      .map((r) =>
        [
          r.id,
          r.memberId,
          r.amount,
          r.method,
          r.receipt,
          r.paidAt.toISOString(),
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');
    return header + body;
  }
}

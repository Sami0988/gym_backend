import { Inject, Injectable } from '@nestjs/common';
import { and, eq, ilike, isNull, lte, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  members,
  NewMember,
  Member,
} from '../../database/schema/members.schema';

export interface ListMembersFilters {
  status?: 'active' | 'expired' | 'suspended';
  search?: string;
  page: number;
  limit: number;
}

@Injectable()
export class MembersRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewMember): Promise<Member> {
    const [member] = await this.db.insert(members).values(data).returning();
    return member;
  }

  async findAll(filters: ListMembersFilters) {
    const where = [isNull(members.deletedAt)] as Parameters<typeof and>;
    if (filters.status) where.push(eq(members.status, filters.status));
    if (filters.search) {
      where.push(ilike(members.fullName, `%${filters.search}%`));
    }
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(members)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(members)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findById(id: string): Promise<Member | undefined> {
    const [member] = await this.db
      .select()
      .from(members)
      .where(and(eq(members.id, id), isNull(members.deletedAt)))
      .limit(1);
    return member;
  }

  async findByQrCode(qrCode: string): Promise<Member | undefined> {
    const [member] = await this.db
      .select()
      .from(members)
      .where(and(eq(members.qrCode, qrCode), isNull(members.deletedAt)))
      .limit(1);
    return member;
  }

  async update(id: string, data: Partial<NewMember>): Promise<Member> {
    const [member] = await this.db
      .update(members)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(members.id, id), isNull(members.deletedAt)))
      .returning();
    return member;
  }

  async softDelete(id: string): Promise<Member> {
    const [member] = await this.db
      .update(members)
      .set({
        deletedAt: new Date(),
        status: 'suspended',
        updatedAt: new Date(),
      })
      .where(and(eq(members.id, id), isNull(members.deletedAt)))
      .returning();
    return member;
  }

  async updateExpiry(id: string, expiryDate: string): Promise<Member> {
    const [member] = await this.db
      .update(members)
      .set({ expiryDate, status: 'active', updatedAt: new Date() })
      .where(and(eq(members.id, id), isNull(members.deletedAt)))
      .returning();
    return member;
  }

  async getExpiringSoon(
    days: number,
    filters: { page: number; limit: number } = { page: 1, limit: 20 },
  ): Promise<{ rows: Member[]; total: number }> {
    const future = new Date();
    future.setDate(future.getDate() + days);
    const futureStr = future.toISOString().slice(0, 10);
    const where = [
      isNull(members.deletedAt),
      lte(members.expiryDate, futureStr),
    ] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(members)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(members)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async expireOverdueMembers(): Promise<number> {
    const today = new Date().toISOString().slice(0, 10);
    const result = await this.db
      .update(members)
      .set({ status: 'expired', updatedAt: new Date() })
      .where(
        and(
          isNull(members.deletedAt),
          eq(members.status, 'active'),
          lte(members.expiryDate, today),
        ),
      )
      .returning({ id: members.id });
    return result.length;
  }
}

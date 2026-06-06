import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  membershipPlans,
  NewMembershipPlan,
  MembershipPlan,
} from '../../database/schema/membership-plans.schema';

export interface ListPlansFilters {
  page: number;
  limit: number;
}

@Injectable()
export class MembershipPlansRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewMembershipPlan): Promise<MembershipPlan> {
    const [plan] = await this.db
      .insert(membershipPlans)
      .values(data)
      .returning();
    return plan;
  }

  async findAll(filters: ListPlansFilters) {
    const where = [isNull(membershipPlans.deletedAt)] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(membershipPlans)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(membershipPlans)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findById(id: string): Promise<MembershipPlan | undefined> {
    const [plan] = await this.db
      .select()
      .from(membershipPlans)
      .where(and(eq(membershipPlans.id, id), isNull(membershipPlans.deletedAt)))
      .limit(1);
    return plan;
  }

  async update(
    id: string,
    data: Partial<NewMembershipPlan>,
  ): Promise<MembershipPlan> {
    const [plan] = await this.db
      .update(membershipPlans)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(membershipPlans.id, id), isNull(membershipPlans.deletedAt)))
      .returning();
    return plan;
  }

  async softDelete(id: string): Promise<MembershipPlan> {
    const [plan] = await this.db
      .update(membershipPlans)
      .set({ isActive: false, deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(membershipPlans.id, id), isNull(membershipPlans.deletedAt)))
      .returning();
    return plan;
  }
}

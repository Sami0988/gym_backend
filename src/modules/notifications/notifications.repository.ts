import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  notifications,
  NewNotification,
  Notification,
} from '../../database/schema/notifications.schema';

@Injectable()
export class NotificationsRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewNotification): Promise<Notification> {
    const [row] = await this.db.insert(notifications).values(data).returning();
    return row;
  }

  async findAll(filters: { page: number; limit: number }) {
    const where = [isNull(notifications.deletedAt)] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(notifications)
      .where(and(...where))
      .orderBy(sql`${notifications.createdAt} desc`)
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async markAsSent(id: string): Promise<Notification> {
    const [row] = await this.db
      .update(notifications)
      .set({ isSent: true, sentAt: new Date() })
      .where(and(eq(notifications.id, id), isNull(notifications.deletedAt)))
      .returning();
    return row;
  }

  async count(): Promise<number> {
    const result = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(isNull(notifications.deletedAt));
    return result[0]?.count ?? 0;
  }

  async countPending(): Promise<number> {
    const result = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(
        and(isNull(notifications.deletedAt), eq(notifications.isSent, false)),
      );
    return result[0]?.count ?? 0;
  }
}

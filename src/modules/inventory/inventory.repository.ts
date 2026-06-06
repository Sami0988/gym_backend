import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, lte, sql } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  inventory,
  NewInventoryItem,
  InventoryItem,
} from '../../database/schema/inventory.schema';

export interface ListInventoryFilters {
  category?: string;
  condition?: 'good' | 'needs_repair' | 'broken';
  page: number;
  limit: number;
}

@Injectable()
export class InventoryRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async create(data: NewInventoryItem): Promise<InventoryItem> {
    const [row] = await this.db.insert(inventory).values(data).returning();
    return row;
  }

  async findAll(filters: ListInventoryFilters) {
    const where = [isNull(inventory.deletedAt)] as Parameters<typeof and>;
    if (filters.category) {
      where.push(eq(inventory.category, filters.category));
    }
    if (filters.condition) {
      where.push(eq(inventory.condition, filters.condition));
    }
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(inventory)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(inventory)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }

  async findById(id: string): Promise<InventoryItem | undefined> {
    const [row] = await this.db
      .select()
      .from(inventory)
      .where(and(eq(inventory.id, id), isNull(inventory.deletedAt)))
      .limit(1);
    return row;
  }

  async update(
    id: string,
    data: Partial<NewInventoryItem>,
  ): Promise<InventoryItem> {
    const [row] = await this.db
      .update(inventory)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(inventory.id, id), isNull(inventory.deletedAt)))
      .returning();
    return row;
  }

  async softDelete(id: string): Promise<InventoryItem> {
    const [row] = await this.db
      .update(inventory)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(inventory.id, id), isNull(inventory.deletedAt)))
      .returning();
    return row;
  }

  async getMaintenanceDue(filters: { page: number; limit: number }) {
    const today = new Date().toISOString().slice(0, 10);
    const where = [
      isNull(inventory.deletedAt),
      lte(inventory.nextMaintenanceDate, today),
    ] as Parameters<typeof and>;
    const offset = (filters.page - 1) * filters.limit;
    const rows = await this.db
      .select()
      .from(inventory)
      .where(and(...where))
      .limit(filters.limit)
      .offset(offset);
    const countRows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(inventory)
      .where(and(...where));
    return { rows, total: countRows[0]?.count ?? 0 };
  }
}

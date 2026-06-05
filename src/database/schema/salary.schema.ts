import { sql } from 'drizzle-orm';
import {
  decimal,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { staff } from './staff.schema';
import { deletedAt } from './_columns';

export const salary = pgTable('salary', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  staffId: uuid('staff_id')
    .notNull()
    .references(() => staff.id, { onDelete: 'cascade' }),
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  month: integer('month').notNull(),
  year: integer('year').notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }).notNull().defaultNow(),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: deletedAt(),
});

export type Salary = typeof salary.$inferSelect;
export type NewSalary = typeof salary.$inferInsert;

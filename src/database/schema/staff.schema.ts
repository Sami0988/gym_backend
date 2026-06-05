import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  decimal,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { staffRoleEnum } from './enums';
import { users } from './users.schema';
import { deletedAt } from './_columns';

export const staff = pgTable('staff', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  fullName: varchar('full_name', { length: 150 }).notNull(),
  phone: varchar('phone', { length: 30 }).notNull(),
  role: staffRoleEnum('role').notNull(),
  salary: decimal('salary', { precision: 12, scale: 2 }).notNull(),
  photoUrl: text('photo_url'),
  isActive: boolean('is_active').notNull().default(true),
  joinDate: date('join_date').notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: deletedAt(),
});

export type Staff = typeof staff.$inferSelect;
export type NewStaff = typeof staff.$inferInsert;

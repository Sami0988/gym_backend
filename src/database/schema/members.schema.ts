import { sql } from 'drizzle-orm';
import {
  date,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { genderEnum, memberStatusEnum } from './enums';
import { users } from './users.schema';
import { membershipPlans } from './membership-plans.schema';
import { deletedAt } from './_columns';

export const members = pgTable('members', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: uuid('user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  fullName: varchar('full_name', { length: 150 }).notNull(),
  phone: varchar('phone', { length: 30 }).notNull(),
  email: varchar('email', { length: 255 }),
  gender: genderEnum('gender'),
  dateOfBirth: date('date_of_birth'),
  photoUrl: text('photo_url'),
  emergencyContact: varchar('emergency_contact', { length: 150 }),
  emergencyPhone: varchar('emergency_phone', { length: 30 }),
  membershipPlanId: uuid('membership_plan_id').references(
    () => membershipPlans.id,
    { onDelete: 'set null' },
  ),
  status: memberStatusEnum('status').notNull().default('active'),
  qrCode: text('qr_code').notNull().unique(),
  joinDate: date('join_date').notNull().defaultNow(),
  expiryDate: date('expiry_date'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: deletedAt(),
});

export type Member = typeof members.$inferSelect;
export type NewMember = typeof members.$inferInsert;

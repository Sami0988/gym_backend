import { sql } from 'drizzle-orm';
import {
  date,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { paymentMethodEnum } from './enums';
import { members } from './members.schema';
import { membershipPlans } from './membership-plans.schema';
import { deletedAt } from './_columns';

export const payments = pgTable('payments', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  memberId: uuid('member_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),
  amount: text('amount').notNull(),
  paymentMethod: paymentMethodEnum('payment_method').notNull(),
  membershipPlanId: uuid('membership_plan_id').references(
    () => membershipPlans.id,
    { onDelete: 'set null' },
  ),
  paidAt: timestamp('paid_at', { withTimezone: true }).notNull().defaultNow(),
  expiryDate: date('expiry_date'),
  receiptNumber: varchar('receipt_number', { length: 50 }).notNull().unique(),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: deletedAt(),
});

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;

import { sql } from 'drizzle-orm';
import { date, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { staff } from './staff.schema';
import { deletedAt } from './_columns';

export const staffAttendance = pgTable('staff_attendance', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  staffId: uuid('staff_id')
    .notNull()
    .references(() => staff.id, { onDelete: 'cascade' }),
  checkInTime: timestamp('check_in_time', { withTimezone: true })
    .notNull()
    .defaultNow(),
  checkOutTime: timestamp('check_out_time', { withTimezone: true }),
  date: date('date').notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: deletedAt(),
});

export type StaffAttendance = typeof staffAttendance.$inferSelect;
export type NewStaffAttendance = typeof staffAttendance.$inferInsert;

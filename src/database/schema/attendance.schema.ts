import { sql } from 'drizzle-orm';
import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { attendanceMethodEnum } from './enums';
import { members } from './members.schema';
import { deletedAt } from './_columns';

export const attendance = pgTable('attendance', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  memberId: uuid('member_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),
  checkInTime: timestamp('check_in_time', { withTimezone: true })
    .notNull()
    .defaultNow(),
  checkOutTime: timestamp('check_out_time', { withTimezone: true }),
  method: attendanceMethodEnum('method').notNull().default('qr'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: deletedAt(),
});

export type Attendance = typeof attendance.$inferSelect;
export type NewAttendance = typeof attendance.$inferInsert;

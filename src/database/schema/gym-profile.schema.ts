import { sql } from 'drizzle-orm';
import {
  pgTable,
  text,
  time,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { languageEnum } from './enums';
import { deletedAt } from './_columns';

export const gymProfile = pgTable('gym_profile', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  name: varchar('name', { length: 200 }).notNull(),
  logoUrl: text('logo_url'),
  address: text('address'),
  phone: varchar('phone', { length: 30 }),
  email: varchar('email', { length: 255 }),
  openTime: time('open_time'),
  closeTime: time('close_time'),
  language: languageEnum('language').notNull().default('en'),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: deletedAt(),
});

export type GymProfile = typeof gymProfile.$inferSelect;
export type NewGymProfile = typeof gymProfile.$inferInsert;

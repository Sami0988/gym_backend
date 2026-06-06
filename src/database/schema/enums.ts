import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
  'admin',
  'receptionist',
  'staff',
  'member',
]);

export const memberStatusEnum = pgEnum('member_status', [
  'active',
  'expired',
  'suspended',
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'cash',
  'cbe',
  'telebirr',
]);

export const attendanceMethodEnum = pgEnum('attendance_method', [
  'qr',
  'manual',
]);

export const staffRoleEnum = pgEnum('staff_role', [
  'receptionist',
  'cleaner',
  'security',
]);

export const equipmentConditionEnum = pgEnum('equipment_condition', [
  'good',
  'needs_repair',
  'broken',
]);

export const notificationTypeEnum = pgEnum('notification_type', [
  'expiry',
  'payment',
  'birthday',
  'announcement',
]);

export const languageEnum = pgEnum('language', ['en', 'am']);

export const genderEnum = pgEnum('gender', ['male', 'female', 'other']);

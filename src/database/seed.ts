import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq } from 'drizzle-orm';
import { ConfigService } from '@nestjs/config';
import { appConfig } from '../config/app.config';
import { users } from './schema/users.schema';
import { membershipPlans } from './schema/membership-plans.schema';
import { gymProfile } from './schema/gym-profile.schema';
import * as schema from './schema';

async function main() {
  const cfg = new ConfigService({ app: appConfig() });
  const url = cfg.get<string>('app.databaseUrl');
  if (!url) throw new Error('DATABASE_URL missing');

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema });

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@gym.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe!2026';
  const bcryptRounds = cfg.get<number>('app.bcrypt.rounds') ?? 12;

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail.toLowerCase()))
    .limit(1);
  if (existing.length > 0) {
    console.log(`[seed] Admin user ${adminEmail} already exists — skipping`);
  } else {
    const hashed = await bcrypt.hash(adminPassword, bcryptRounds);
    await db.insert(users).values({
      email: adminEmail.toLowerCase(),
      password: hashed,
      role: 'admin',
    });
    console.log(`[seed] Created admin user ${adminEmail}`);
    console.log(`[seed] Password: ${adminPassword}`);
    console.log(
      '[seed] NOTE: Admin MFA is not pre-enabled. On first login the API will return mfaSetupRequired=true; call POST /auth/mfa/setup-public then POST /auth/mfa/enable-public with a TOTP code, then login again.',
    );
  }

  const defaultPlans = [
    {
      name: '1 Month',
      durationDays: '30',
      price: '1500.00',
      description: 'Monthly membership',
    },
    {
      name: '3 Months',
      durationDays: '90',
      price: '4000.00',
      description: 'Quarterly membership (save 500)',
    },
    {
      name: '6 Months',
      durationDays: '180',
      price: '7500.00',
      description: 'Half-year membership (save 1500)',
    },
    {
      name: '1 Year',
      durationDays: '365',
      price: '14000.00',
      description: 'Annual membership (save 4000)',
    },
  ];

  for (const plan of defaultPlans) {
    const found = await db
      .select()
      .from(membershipPlans)
      .where(eq(membershipPlans.name, plan.name))
      .limit(1);
    if (found.length > 0) {
      console.log(`[seed] Plan "${plan.name}" already exists — skipping`);
      continue;
    }
    await db.insert(membershipPlans).values({ ...plan, isActive: true });
    console.log(`[seed] Created plan "${plan.name}"`);
  }

  const profile = await db.select().from(gymProfile).limit(1);
  if (profile.length === 0) {
    await db.insert(gymProfile).values({ name: 'My Gym', language: 'en' });
    console.log('[seed] Created default gym profile');
  }

  await client.end();
  console.log('[seed] Done');
}

main().catch((err) => {
  console.error('[seed] Failed', err);
  process.exit(1);
});

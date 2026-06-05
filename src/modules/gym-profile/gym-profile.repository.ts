import { Inject, Injectable } from '@nestjs/common';
import { isNull } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import {
  gymProfile,
  GymProfile,
  NewGymProfile,
} from '../../database/schema/gym-profile.schema';

@Injectable()
export class GymProfileRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async get(): Promise<GymProfile | undefined> {
    const [row] = await this.db
      .select()
      .from(gymProfile)
      .where(isNull(gymProfile.deletedAt))
      .limit(1);
    return row;
  }

  async ensureExists(): Promise<GymProfile> {
    const existing = await this.get();
    if (existing) return existing;
    const data: NewGymProfile = {
      name: 'My Gym',
      language: 'en',
    };
    const [row] = await this.db.insert(gymProfile).values(data).returning();
    return row;
  }

  async update(data: Partial<NewGymProfile>): Promise<GymProfile> {
    await this.ensureExists();
    const [row] = await this.db
      .update(gymProfile)
      .set({ ...data, updatedAt: new Date() })
      .where(isNull(gymProfile.deletedAt))
      .returning();
    return row;
  }
}

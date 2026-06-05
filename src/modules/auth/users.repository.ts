import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import { users, NewUser, User } from '../../database/schema/users.schema';
import type { AppDatabase } from '../../database/providers/database.provider';

@Injectable()
export class UsersRepository {
  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.email, email.toLowerCase()), isNull(users.deletedAt)))
      .limit(1);
    return user;
  }

  async findById(id: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
      .limit(1);
    return user;
  }

  async create(data: NewUser): Promise<User> {
    const [user] = await this.db
      .insert(users)
      .values({ ...data, email: data.email.toLowerCase() })
      .returning();
    return user;
  }

  async updateRefreshToken(
    id: string,
    token: string | null,
    family?: string | null,
  ): Promise<void> {
    await this.db
      .update(users)
      .set({
        refreshToken: token,
        refreshTokenFamily: family ?? null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
  }

  async updateMfaSecret(id: string, secret: string): Promise<void> {
    await this.db
      .update(users)
      .set({ mfaSecret: secret, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async enableMfa(id: string, recoveryCodeHashes: string[]): Promise<void> {
    await this.db
      .update(users)
      .set({
        mfaEnabled: true,
        mfaRecoveryCodes: recoveryCodeHashes,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
  }

  async disableMfa(id: string): Promise<void> {
    await this.db
      .update(users)
      .set({
        mfaEnabled: false,
        mfaSecret: null,
        mfaRecoveryCodes: [],
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
  }

  async consumeRecoveryCode(
    id: string,
    remainingHashes: string[],
  ): Promise<void> {
    await this.db
      .update(users)
      .set({ mfaRecoveryCodes: remainingHashes, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async markLogin(id: string): Promise<void> {
    await this.db
      .update(users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    await this.db
      .update(users)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async softDelete(id: string): Promise<void> {
    await this.db
      .update(users)
      .set({ deletedAt: new Date(), isActive: false, refreshToken: null })
      .where(eq(users.id, id));
  }

  async invalidateAllTokens(id: string): Promise<void> {
    await this.db
      .update(users)
      .set({
        refreshToken: null,
        refreshTokenFamily: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
  }
}

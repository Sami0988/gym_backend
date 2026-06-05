import { Controller, Get, Inject } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import { sql } from 'drizzle-orm';

interface CheckResult {
  status: 'ok' | 'down';
  latencyMs: number;
  error?: string;
}

@Controller('health')
export class HealthController {
  private readonly startedAt = Date.now();

  constructor(@Inject(DATABASE_TOKEN) private readonly db: AppDatabase) {}

  @Public()
  @Get()
  root() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Public()
  @Get('detailed')
  async detailed() {
    const [dbCheck] = await Promise.all([this.checkDatabase()]);
    const allOk = dbCheck.status === 'ok';
    return {
      status: allOk ? 'ok' : 'degraded',
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      timestamp: new Date().toISOString(),
      version: process.env.APP_VERSION ?? '0.0.1',
      node: process.version,
      env: process.env.NODE_ENV ?? 'development',
      checks: { database: dbCheck },
    };
  }

  private async checkDatabase(): Promise<CheckResult> {
    const start = Date.now();
    try {
      await this.db.execute(sql`SELECT 1`);
      return { status: 'ok', latencyMs: Date.now() - start };
    } catch (err) {
      return {
        status: 'down',
        latencyMs: Date.now() - start,
        error: (err as Error).message,
      };
    }
  }
}

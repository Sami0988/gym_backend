import { FactoryProvider, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../schema';
import { DATABASE_TOKEN } from './database.constants';

export const databaseProvider: FactoryProvider = {
  provide: DATABASE_TOKEN,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const logger = new Logger('DatabaseProvider');
    const url = config.get<string>('app.databaseUrl');
    if (!url) {
      throw new Error('DATABASE_URL is not configured');
    }
    const client = postgres(url, { max: 10 });
    const db = drizzle(client, { schema });
    logger.log('Database connection established');
    return db;
  },
};

export type AppDatabase = ReturnType<typeof drizzle<typeof schema>>;

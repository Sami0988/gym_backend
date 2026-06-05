import { Global, Module } from '@nestjs/common';
import { databaseProvider } from './providers/database.provider';
import { DATABASE_TOKEN } from './providers/database.constants';

@Global()
@Module({
  providers: [databaseProvider],
  exports: [DATABASE_TOKEN],
})
export class DatabaseModule {}

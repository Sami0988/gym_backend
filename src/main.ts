import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { sql } from 'drizzle-orm';
import { AppModule } from './app.module';
import { DATABASE_TOKEN } from './database/providers/database.constants';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { SanitizePipe } from './common/pipes/sanitize.pipe';
import { VersionHeaderMiddleware } from './common/middleware/version-header.middleware';
import type { AppDatabase } from './database/providers/database.provider';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  const config = app.get(ConfigService);
  const version = config.get<string>('app.apiVersion') ?? '1.0.0';
  const port = config.get<number>('app.port') ?? 3000;
  const nodeEnv = config.get<string>('app.nodeEnv') ?? 'development';

  try {
    const db = app.get<AppDatabase>(DATABASE_TOKEN);
    await db.execute(sql`SELECT 1`);
    logger.log('Database connection verified at boot');
  } catch (err) {
    logger.error(
      'Database connection failed at boot — refusing to start',
      (err as Error).stack,
    );
    process.exit(1);
  }

  app.use(helmet());
  app.use(cookieParser());
  const versionMw = new VersionHeaderMiddleware(config);
  app.use((req, res, next) => versionMw.use(req, res, next));

  const origins = config.get<string[]>('app.cors.origins') ?? [];
  app.enableCors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (origins.length === 0 || origins.includes(origin))
        return cb(null, true);
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  });

  app.useGlobalPipes(
    new SanitizePipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Gym Management System API')
    .setDescription('REST API for the gym management system')
    .setVersion(version)
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port);
  logger.log(`API v${version} listening on :${port} [${nodeEnv}]`);
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap application', err);
  process.exit(1);
});

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import type { Config } from './common/config.js';

export async function createApp(config: Config, databaseFolder?: string, quiet = false) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.with(config, databaseFolder), {
    logger: quiet ? ['error', 'fatal'] : ['log', 'warn', 'error', 'fatal'],
    abortOnError: false,
  });
  app.use(helmet());
  app.useBodyParser('json', { limit: '50kb' });
  if (config.corsOrigin) app.enableCors({ origin: config.corsOrigin });
  // A field that no DTO names is refused, so "role": "admin" or "price": 1 cannot slip through.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();
  return app;
}

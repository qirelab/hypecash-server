import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import * as express from 'express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.use('/public', express.static(join(__dirname, '..', 'public')));
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.CLIENT_URI,
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();

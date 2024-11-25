import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());
  if (process.env.NODE_ENV === 'development') {
    app.enableCors({
      origin: process.env.CLIENT_URI,
      credentials: true,
    });
  }

  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();

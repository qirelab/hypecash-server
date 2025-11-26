import 'reflect-metadata';
import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = new DocumentBuilder()
    .setTitle('HypeCash API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: false,
  }));
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', true);

  if (process.env.NODE_ENV === 'production') {
    expressApp.use((req, res, next) => {
      const isSecure = req.secure ||
        req.header('x-forwarded-proto') === 'https' ||
        req.header('x-forwarded-proto') === 'HTTPS';

      if (!isSecure) {
        const host = req.header('host') || req.get('host');
        if (host) {
          return res.redirect(301, `https://${host}${req.originalUrl || req.url}`);
        }
      }
      next();
    });
  }

  app.setGlobalPrefix('api/v1');
  app.use('/public', express.static(join(__dirname, '..', 'public')));
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.CLIENT_URI?.split(','),
    credentials: true,
  });
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);
  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();

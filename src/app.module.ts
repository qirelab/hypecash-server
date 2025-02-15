import * as path from 'path';
import { Module } from '@nestjs/common';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { ServeStaticModule } from '@nestjs/serve-static';
import { MailerModule } from '@nestjs-modules/mailer';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseModule } from '@/config/database.module';
import { User } from '@/modules/user/entities/user.entity';
import { SeleniumService } from './untils/selenium.service';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { Offer } from './modules/offer/entities/offer.entity';
import { OfferModule } from './modules/offer/offer.module';
import { TaskModule } from './modules/task/task.module';
import { ResetPasswordLogsModule } from './modules/resetPasswordLogs/resetPasswordLogs.module';
import { ResetPasswordLogs } from './modules/resetPasswordLogs/entities/resetPasswordLogs.entity';
import { SteamModule } from './modules/steam/steam.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: path.join(__dirname, '..', 'public'),
      serveRoot: '/public/',
    }),
    DatabaseModule,
    TypeOrmModule.forFeature([User, Offer, ResetPasswordLogs]),
    UserModule,
    AuthModule,
    SteamModule,
    OfferModule,
    TaskModule,
    ResetPasswordLogsModule,
    MailerModule.forRoot({
      transport: {
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_PASSWORD,
        },
      },
      defaults: {
        from: '"HypeCash" <no-reply@hypecash.com>',
      },
      template: {
        dir: __dirname + '/templates',
        adapter: new HandlebarsAdapter(),
        options: {
          strict: true,
        },
      },
    }),
  ],
  providers: [SeleniumService],
})
export class AppModule { }

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database.module';
import { SeleniumService } from './selenium.service';

@Module({
  imports: [DatabaseModule],
  controllers: [AppController],
  providers: [AppService, SeleniumService],
})
export class AppModule { }

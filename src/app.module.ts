import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './config/database.module';
import { SeleniumService } from './untils/selenium.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './modules/user/entities/user.entity';
import { Task } from './modules/task/entities/task.entity';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [DatabaseModule, TypeOrmModule.forFeature([User, Task]), UserModule],
  controllers: [AppController],
  providers: [AppService, SeleniumService],
})
export class AppModule { }

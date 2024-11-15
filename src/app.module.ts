import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database.module';
import { SeleniumService } from './selenium.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user/entities/user.entity';
import { Task } from './task/entities/task.entity';
import { UserModule } from './user/user.module';

@Module({
  imports: [DatabaseModule, TypeOrmModule.forFeature([User, Task]), UserModule],
  controllers: [AppController],
  providers: [AppService, SeleniumService],
})
export class AppModule { }

import { Module } from '@nestjs/common';
import { DatabaseModule } from 'src/config/database.module';
import { SeleniumService } from './untils/selenium.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/modules/user/entities/user.entity';
import { Task } from './modules/task/entities/task.entity';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';

@Module({
  imports: [
    DatabaseModule,
    TypeOrmModule.forFeature([User, Task]),
    UserModule,
    AuthModule,
  ],
  providers: [SeleniumService],
})
export class AppModule {}

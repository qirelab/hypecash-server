import { Controller, Get, Body, Delete, Patch, Param, Res, UseGuards } from '@nestjs/common';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { type Response } from 'express';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) { }
  @Get()
  async getAllUsers(): Promise<User[]> {
    return await this.userService.findAll();
  }

  @Patch(':id')
  @UseGuards(FirebaseAuthGuard)
  async updateUser(@Param('id') id: string, @Body() userData: Partial<User>): Promise<User> {
    return await this.userService.update(id, userData);
  }

  @Delete(':id')
  @UseGuards(FirebaseAuthGuard)
  async deleteUser(@Param('id') id: string, @Res() res: Response): Promise<void> {
    try {
      const deletedUser = await this.userService.delete(id);
      res.clearCookie('session').status(200).json(deletedUser);
    } catch (error) {
      res.status(error.status || 500).json({ message: error.message });
    }
  }
}

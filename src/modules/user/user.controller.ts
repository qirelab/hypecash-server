import { Controller, Get, Body, Delete, Patch, Param, Res, UseGuards, Req, ForbiddenException } from '@nestjs/common';
import { type Response } from 'express';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) { }
  @Get()
  async getAllUsers(): Promise<User[]> {
    return await this.userService.findAll();
  }

  @Patch(':id')
  @UseGuards(FirebaseAuthGuard)
  async updateUser(@Req() req: ReqWithUser, @Param('id') id: string, @Body() userData: Partial<User>): Promise<User> {
    if (req.user.uid !== id) throw new ForbiddenException();
    return await this.userService.update(id, userData);
  }

  @Delete(':id')
  @UseGuards(FirebaseAuthGuard)
  async deleteUser(@Req() req: ReqWithUser, @Param('id') id: string, @Res() res: Response): Promise<void> {
    if (req.user.uid !== id) throw new ForbiddenException();
    const deletedUser = await this.userService.delete(id);
    res.clearCookie('session').status(200).json(deletedUser);
  }
}

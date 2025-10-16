import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { admin } from '../auth/firebase-admin.module';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/user.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User, 'postgres')
    private readonly userRepository: Repository<User>,
    private readonly notificationGateway: NotificationsGateway,
  ) { }

  async findOne(uid: string): Promise<User | undefined> {
    return await this.userRepository.findOne({
      where: { uid },
    });
  }

  async findOneByReferralLink(referralLink: string): Promise<User | undefined> {
    return await this.userRepository.findOne({
      where: { referralLink },
    });
  }

  async increaseBalance(uid: string, amount: number, manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(User) : this.userRepository;
    const user = await repo.findOneBy({ uid });
    if (!user) {
      throw new NotFoundException(`User with uid ${uid} not found`);
    }

    await repo.increment({ uid }, 'balance', amount);
    const updatedUser = await repo.findOneBy({ uid });

    this.notificationGateway.sendUpdateBalance(uid, updatedUser.balance);
    return updatedUser.balance;
  }

  async decreaseBalance(uid: string, amount: number, manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(User) : this.userRepository;
    const user = await repo.findOneBy({ uid });
    if (!user) {
      throw new NotFoundException(`User with uid ${uid} not found`);
    }

    if (user.balance < amount) {
      throw new BadRequestException('Insufficient funds');
    }

    await repo.increment({ uid }, 'balance', -amount);
    const updatedUser = await repo.findOneBy({ uid });

    this.notificationGateway.sendUpdateBalance(uid, updatedUser.balance);
    return updatedUser.balance;
  }

  async findOneByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email },
    });
  }

  async findAll(): Promise<User[]> {
    return await this.userRepository.find();
  }

  async create(userData: Partial<User>): Promise<User> {
    const user = this.userRepository.create(userData);
    return await this.userRepository.save(user);
  }

  async update(uid: string, updateData: UpdateUserDto): Promise<User> {
    const existingUser = await this.userRepository.findOneBy({ uid });
    if (!existingUser) {
      throw new NotFoundException(`User with uid ${uid} not found`);
    }
    if (updateData.referralLink) {
      const userWithReferralLink = await this.userRepository.findOneBy({
        referralLink: updateData.referralLink,
      });
      if (userWithReferralLink) {
        throw new ConflictException('Value is already in use');
      }
    }
    try {
      await admin.auth().updateUser(uid, {
        ...updateData,
      });
    } catch (error) {
      if (error.code === 'auth/email-already-exists') {
        throw new ConflictException('The email address is already use');
      }
    }
    Object.assign(existingUser, updateData);
    return await this.userRepository.save(existingUser);
  }

  async delete(uid: string): Promise<User> {
    const existingUser = await this.userRepository.findOneBy({ uid });
    if (!existingUser) {
      throw new NotFoundException(`User with uid ${uid} not found`);
    }
    await admin.auth().deleteUser(uid);
    await admin.app().database().ref(`profiles/${uid}`).remove();
    await this.userRepository.remove(existingUser);
    return existingUser;
  }

  async updateUserTier(uid: string, newTier: number): Promise<User | undefined> {
    const user = await this.userRepository.findOneBy({ uid });

    if (!user) {
      return undefined;
    }

    user.tier = newTier;
    const result = await this.userRepository.save(user);
    this.notificationGateway.sendUpdateTier(uid, newTier);
    return result;
  }

  async checkBalance(uid: string, amount: number, manager?: EntityManager): Promise<boolean> {
    const repo = manager ? manager.getRepository(User) : this.userRepository;
    const user = await repo.findOneBy({ uid });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.balance < amount) {
      throw new BadRequestException('Insufficient funds');
    }
    return true;
  }

  async changeBalance(uid: string, amount: number): Promise<User> {
    const user = await this.findOne(uid);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const newBalance = Number(user.balance) + Number(amount);
    if (newBalance < 0) {
      throw new BadRequestException('Insufficient balance');
    }
    user.balance = newBalance;
    return this.userRepository.save(user);
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findOne(condition: { uid: string }): Promise<User | undefined> {
    return await this.userRepository.findOne({
      where: { uid: condition.uid },
    });
  }

  async findAll(): Promise<User[]> {
    return await this.userRepository.find();
  }

  async create(userData: Partial<User>): Promise<User> {
    const user = this.userRepository.create(userData);
    return await this.userRepository.save(user);
  }

  async update(uid: string, updateData: Partial<User>): Promise<User> {
    const user = await this.findOne({ uid });
    if (!user) {
      throw new Error('User not found');
    }

    Object.assign(user, updateData);

    return await this.userRepository.save(user);
  }
}

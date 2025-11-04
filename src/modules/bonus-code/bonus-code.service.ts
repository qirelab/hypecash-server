import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { User } from '@/modules/user/entities/user.entity';
import { UserService } from '@/modules/user/user.service';
import { BalanceTransactionService } from '@/modules/balanceTransaction/balanceTransaction.service';
import { BalanceChangeTypeEnum, BalanceChangeReasonEnum } from '@/modules/balanceTransaction/types/balanceTransaction.type';
import { BonusCodeUsage } from './entities/bonus-code-usage.entity';
import { BonusCode } from './entities/bonus-code.entity';

@Injectable()
export class BonusCodeService {
  constructor(
    @InjectRepository(BonusCode, 'postgres')
    private readonly bonusCodeRepository: Repository<BonusCode>,
    @InjectRepository(BonusCodeUsage, 'postgres')
    private readonly bonusCodeUsageRepository: Repository<BonusCodeUsage>,
    @InjectRepository(User, 'postgres')
    private readonly userRepository: Repository<User>,
    private readonly userService: UserService,
    private readonly balanceTransactionService: BalanceTransactionService,
  ) { }

  async applyBonusCode(userUid: string, code: string, manager?: EntityManager): Promise<{ bonusAmount: number }> {
    const bonusCodeRepo = manager ? manager.getRepository(BonusCode) : this.bonusCodeRepository;
    const usageRepo = manager ? manager.getRepository(BonusCodeUsage) : this.bonusCodeUsageRepository;
    const userRepo = manager ? manager.getRepository(User) : this.userRepository;

    const bonusCode = await bonusCodeRepo.findOne({
      where: { code: code.toUpperCase() },
      relations: ['usages'],
    });

    if (!bonusCode) {
      throw new NotFoundException('Bonus code not found');
    }

    if (!bonusCode.isActive) {
      throw new BadRequestException('Bonus code is not active');
    }

    if (bonusCode.expiresAt && bonusCode.expiresAt < new Date()) {
      throw new BadRequestException('Bonus code has expired');
    }

    const existingUsage = await usageRepo.findOne({
      where: {
        bonusCodeId: bonusCode.id,
        userUid,
      },
    });

    if (existingUsage) {
      throw new ConflictException('You have already used this bonus code');
    }

    const user = await userRepo.findOne({ where: { uid: userUid } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.createBonusCodeUsage({
      bonusCodeId: bonusCode.id,
      userUid,
    }, manager);

    await this.userService.increaseBalance(userUid, bonusCode.bonusAmount, manager);
    await this.balanceTransactionService.createTransaction(
      {
        userUid,
        amount: bonusCode.bonusAmount,
        type: BalanceChangeTypeEnum.Credit,
        reason: BalanceChangeReasonEnum.BonusCode,
        relatedEntityId: bonusCode.id,
        reasonCustom: `Bonus code: ${bonusCode.code}`,
      },
      manager,
    );

    return { bonusAmount: bonusCode.bonusAmount };
  }

  async createBonusCodeUsage(data: {
    bonusCodeId: string;
    userUid: string;
  }, manager?: EntityManager): Promise<BonusCodeUsage> {
    const repo = manager ? manager.getRepository(BonusCodeUsage) : this.bonusCodeUsageRepository;
    const usage = repo.create(data);
    await repo.save(usage);
    return usage;
  }

  async createBonusCode(data: {
    code: string;
    bonusAmount: number;
    maxUsageCount?: number | null;
    expiresAt?: Date | null;
    isActive?: boolean;
  }, manager?: EntityManager): Promise<BonusCode> {
    const repo = manager ? manager.getRepository(BonusCode) : this.bonusCodeRepository;

    const existingCode = await repo.findOne({ where: { code: data.code.toUpperCase() } });
    if (existingCode) {
      throw new ConflictException('Bonus code already exists');
    }

    const bonusCode = repo.create({
      ...data,
      code: data.code.toUpperCase(),
    });

    return await repo.save(bonusCode);
  }

  async findAll(manager?: EntityManager): Promise<BonusCode[]> {
    const repo = manager ? manager.getRepository(BonusCode) : this.bonusCodeRepository;
    return await repo.find({
      order: { createdAt: 'DESC' },
      relations: ['usages'],
    });
  }

  async findOne(id: string, manager?: EntityManager): Promise<BonusCode> {
    const repo = manager ? manager.getRepository(BonusCode) : this.bonusCodeRepository;
    const bonusCode = await repo.findOne({
      where: { id },
      relations: ['usages'],
    });
    if (!bonusCode) {
      throw new NotFoundException(`Bonus code with id ${id} not found`);
    }
    return bonusCode;
  }

  async getUserUsages(userUid: string, manager?: EntityManager): Promise<BonusCodeUsage[]> {
    const repo = manager ? manager.getRepository(BonusCodeUsage) : this.bonusCodeUsageRepository;
    return await repo.find({
      where: { userUid },
      relations: ['bonusCode'],
      order: { createdAt: 'DESC' },
    });
  }
}



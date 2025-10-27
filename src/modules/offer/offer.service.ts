import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as geoip from 'geoip-lite';
import { DataSource, EntityManager, In, Not, Repository } from 'typeorm';
import { UserOfferService } from '../userOffer/userOffer.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { UserService } from '../user/user.service';
import { ReferralEarningService } from '../referralEarning/referralEarning.service';
import { TaskService } from '../task/task.service';
import { UserTaskStatusEnum } from '../userTask/type/userTask.type';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { OfferStatusEnum } from '../userOffer/types/userOffer.type';
import { SevenDaysStreakService } from '../sevenDaysStreak/sevenDaysStreak.service';
import { Offer } from './entities/offer.entity';
import { FindAllParams } from './dtos/FindAllParams.dto';
import { OfferMainInfo } from './types/offer.type';
import { BALANCE_RULES } from './constants/balance-rules.const';

@Injectable()
export class OfferService {
  constructor(
    @InjectRepository(Offer, 'postgres')
    private readonly offerRepository: Repository<Offer>,
    private readonly userOfferService: UserOfferService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly userService: UserService,
    private readonly referralEarningService: ReferralEarningService,
    private readonly taskService: TaskService,
    private readonly sevenDaysStreakService: SevenDaysStreakService,
    @InjectDataSource('postgres')
    private dataSource: DataSource,
  ) { }
  private isFetching = false;
  private isFetchingNotik = false;
  private pageLimit = 1;

  async changeStatusToExpiredByGameId(gameIds: string[], partner: string): Promise<void> {
    const offersToExpire = await this.offerRepository.find({
      select: ['id'],
      where: {
        partner,
        status: Not(OfferStatusEnum.Expired),
        gameId: Not(In(gameIds)),
      },
    });

    const offerIds = offersToExpire.map((o) => o.id);
    if (!offerIds.length) return;

    await this.expireOffersByIds(offerIds);
    await this.userOfferService.expireUserOffersByOfferIds(offerIds);
  }

  async expireOffersByIds(offerIds: string[]): Promise<void> {
    if (!offerIds.length) return;

    await this.offerRepository.update(
      { id: In(offerIds) },
      { status: OfferStatusEnum.Expired },
    );
  }

  async handleBalanceChange(
    params: {
      userUid: string;
      amount: number;
      type: BalanceChangeTypeEnum;
      reason: BalanceChangeReasonEnum;
      relatedEntityId: string;
      reasonCustom?: string;
    },
    manager?: EntityManager,
  ) {
    const { userUid, amount, type, reason, relatedEntityId, reasonCustom } = params;

    const execute = async (manager: EntityManager) => {
      if (type === BalanceChangeTypeEnum.Credit) {
        await this.userService.increaseBalance(userUid, amount, manager);
      } else {
        await this.userService.decreaseBalance(userUid, amount, manager);
      }

      await this.balanceTransactionService.createTransaction(
        { userUid, amount, type, reason, relatedEntityId, reasonCustom },
        manager,
      );

      try {
        await this.referralEarningService.findReferrerAndCreateReferralEarning({
          referredUserUid: userUid,
          amount,
          type,
          reason,
          relatedEntityId,
          reasonCustom,
        },
        manager,
        );
      } catch (err) {
        console.error(`Failed to create referral Earning for user ${userUid}:`, err?.message ?? err);
      }

      try {
        await this.sevenDaysStreakService.checkAndMarkCompleted(userUid, manager);
      } catch (err) {
        console.error(`Failed to update streak for user ${userUid}:`, err?.message ?? err);
      }
    };

    if (manager) {
      return await execute(manager);
    }

    return await this.dataSource.manager.transaction(execute);
  }

  async findOfferById(id: string): Promise<Offer | null> {
    return await this.offerRepository.findOne({
      where: { id },
      order: { tasks: { position: 'ASC' } },
    });
  }

  async findOfferByGameIdAndPartner(gameId: string, partner: string): Promise<Offer | null> {
    return await this.offerRepository.findOne({
      where: {
        partner,
        gameId,
      },
    });
  }

  async upsertOffer(offerData: Partial<Offer>, manager?: EntityManager): Promise<Offer> {
    const repo = manager ? manager.getRepository(Offer) : this.offerRepository;
    await repo.upsert(
      {
        ...offerData,
        popularity: offerData.popularity ?? 3,
      },
      ['gameId', 'partner'],
    );
    const offer = await repo.findOneBy({ gameId: offerData.gameId });
    if (!offer) {
      throw new Error('Offer not found after upsert');
    }
    return offer;
  }

  async createOrUpdate(offerData: Partial<Offer>): Promise<void> {
    try {
      if (!offerData.gameId) {
        throw new Error('gameId is required');
      }

      await this.dataSource.manager.transaction(async (manager) => {
        const offer = await this.upsertOffer(offerData, manager);

        const tasksData = offerData.tasks.map((task) => ({
          ...task,
          offerId: offer.id,
        }));

        await this.taskService.upsertMany(tasksData, manager);
      });
    } catch (error) {
      console.error(`Error to upsert offer with gameId: ${offerData.gameId};`, error.message);
    }
  }

  async findAll(
    { offset, limit, type, platform, search, sort, includeExpired }: FindAllParams,
    ip: string,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    offers: OfferMainInfo[];
  }> {
    const country = geoip.lookup(ip)?.country || 'BY';
    const platforms = platform?.split(',') || [];

    const query = this.offerRepository.createQueryBuilder('offer');
    if (!includeExpired) {
      query.where('offer.status = :status', { status: OfferStatusEnum.Active });
    }

    if (type) {
      query.andWhere('offer.type = :type', { type: type });
    }

    if (search) {
      query.andWhere('LOWER(offer.name) LIKE :search', { search: `%${search.toLowerCase()}%` });
    }

    query.andWhere('offer.partner = :partner', { partner: 'Notik' });

    if (country) {
      query.andWhere(`(
    offer.countries IS NULL OR
    offer.countries = '{}' OR
    :country = ANY (offer.countries)
    )`, { country: country });
    }

    if (platforms?.length) {
      const platformConditions = [];

      if (platforms.includes('android')) {
        platformConditions.push('offer.isAndroid = true');
      }
      if (platforms.includes('ios')) {
        platformConditions.push('offer.isIos = true');
      }
      if (platforms.includes('desktop')) {
        platformConditions.push('offer.isDesktop = true');
      }

      if (platformConditions.length) {
        query.andWhere(`(${platformConditions.join(' OR ')})`);
      }
    }

    if (sort === 'lowest' || sort === 'highest') {
      query.orderBy('offer.price', sort === 'lowest' ? 'ASC' : 'DESC');
    } else if (sort === 'popular') {
      query.orderBy('offer.popularity', 'DESC');
    }

    query.skip(offset).take(limit);

    const [offers, total] = await query.getManyAndCount();

    const modifiedOffers: OfferMainInfo[] = offers.map(offer => ({
      id: offer.id,
      name: offer.name,
      type: offer.type,
      price: offer.price,
      image: offer.image,
      isAndroid: offer.isAndroid,
      isIos: offer.isIos,
      isDesktop: offer.isDesktop,
    }));

    return {
      meta: {
        total,
        offset,
        limit,
      },
      offers: modifiedOffers,
    };
  }

  async updateBalanceOnTaskStatusChange(
    uid: string,
    userTaskId: string,
    newTaskStatus: UserTaskStatusEnum,
    currentTaskStatus: UserTaskStatusEnum,
    currentTaskPrice: number,
    reward: number,
    manager?: EntityManager,
  ): Promise<boolean> {
    for (const rule of BALANCE_RULES) {
      if (rule.condition(newTaskStatus, currentTaskStatus, reward, currentTaskPrice)) {
        await this.handleBalanceChange({
          userUid: uid,
          amount: rule.amount(reward, currentTaskPrice),
          type: rule.type,
          reason: rule.reason,
          relatedEntityId: userTaskId,
        }, manager);
        return true;
      }
    }
    return false;
  }

  async createRedirectUrl(url: string, userUid: string, partner: string): Promise<string> {
    if (partner === 'Notik') {
      return url.replace('[user_id]', userUid);
    }
    return `${url}${userUid}`;
  }

  @Cron(CronExpression.EVERY_2_HOURS)
  async fetchAndSaveOffersFromBitlabsAPI(): Promise<void> {
    if (this.isFetching) {
      return;
    }
    try {
      this.isFetching = true;
      const url = `${process.env.BITLABS_URL}`;
      const options = {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'X-S2S-Token': process.env.BITLABS_API_KEY,
        },
      };
      const response = await fetch(url, options);
      const data = await response.json();
      const offers = data.data.offers;

      const transformedOffers = offers.map(({
        id, anchor, events, icon, requirements, description, geo_targeting,
        device_targeting: { operating_systems, platforms }, is_game, click_url,
      }) => ({
        gameId: String(id),
        name: anchor,
        price: events.reduce((total, { points = 0 }) => total + Number(points), 0),
        image: icon,
        description: description,
        isAndroid: operating_systems.some(({ name }) => name === 'android'),
        isIos: operating_systems.some(({ name }) => name === 'ios'),
        isDesktop: platforms.some(({ name }) => name === 'desktop'),
        type: is_game ? 'game' : 'other',
        gameUrl: click_url,
        requirements: requirements,
        partner: 'Bitlabs',
        countries: geo_targeting.countries.map(country => country.country_code),
        status: OfferStatusEnum.Active,
        tasks: events.map(({ id: taskId, name, points = 0 }, index) => ({
          taskId: taskId,
          price: Number(points),
          description: name || '',
          position: index,
        })),
      }),
      );

      const receivedGameIds = transformedOffers.map(offer => offer.gameId);
      await this.changeStatusToExpiredByGameId(receivedGameIds, 'Bitlabs');
      for (const offerData of transformedOffers) {
        await this.createOrUpdate(offerData);
      }
    } catch (error) {
      console.log(error);
      throw new Error('Error when receiving and saving offers: ' + error.message);
    } finally {
      this.isFetching = false;
    }
  }

  @Cron(CronExpression.EVERY_2_HOURS)
  async fetchAndSaveOffersFromNotikAPI(): Promise<void> {
    if (this.isFetchingNotik) {
      return;
    }
    try {
      this.isFetchingNotik = true;
      const baseUrl =
        `${process.env.NOTIK_URL}?api_key=${process.env.NOTIK_API_KEY}
        &pub_id=${process.env.NOTIK_PUB_ID}
        &app_id=${process.env.NOTIK_APP_ID}
        &page=${this.pageLimit}`;

      let url: string | null = baseUrl;
      let allOffers = [];
      let pageCount = 0;

      while (url && pageCount < this.pageLimit) {
        const response = await fetch(url);
        const data = await response.json();

        const offers = data.offers?.data;
        if (!Array.isArray(offers)) {
          throw new Error('Unexpected Notik response: offers.data is not an array');
        }

        allOffers = [...allOffers, ...offers];
        url = data.offers?.next_page_url ?? null;
        pageCount++;
      }

      const transformedOffers = allOffers
        .filter(({ events }) => Array.isArray(events) && events.length > 0)
        .map(({
          offer_id,
          name,
          image_url,
          click_url,
          country_code = [],
          os = [],
          description1 = '',
          description2 = '',
          description3 = '',
          payout = 0,
          events = [],
          categories = [],
        }) => {
          const allTargets = [...os].map((v) => String(v).toLowerCase());
          const hasAll = allTargets.includes('all');
          const isOther = Array.isArray(categories) &&
            categories.some(cat => String(cat).toLowerCase() === 'cpc');

          return {
            gameId: String(offer_id),
            name,
            price: Number((payout * 1000).toFixed(2)),
            image: image_url,
            description: [description1, description2, description3].filter(Boolean).join(' ') || name,
            isAndroid: hasAll || allTargets.includes('android'),
            isIos: hasAll || allTargets.includes('ios'),
            isDesktop: hasAll || allTargets.some(v =>
              ['windows', 'mac os x', 'macos', 'linux', 'desktop'].includes(v),
            ),
            type: isOther ? 'other' : 'game',
            gameUrl: click_url,
            requirements: [description1, description2, description3].filter(Boolean).join(' '),
            partner: 'Notik',
            countries:
              !country_code?.length || (country_code.length === 1 && String(country_code[0]).toLowerCase() === 'all')
                ? []
                : country_code.filter(c => String(c).toLowerCase() !== 'all'),
            status: OfferStatusEnum.Active,
            tasks: events.map(({ id, name, payout }, index) => ({
              taskId: String(id),
              price: Number((payout * 1000).toFixed(2)),
              description: String(name)
                .replace(/^[A-Za-zА-Яа-я]{2}_/, '')
                .replace(/_/g, ' ')
                .trim(),
              position: index,
            })),
          };
        });

      const receivedGameIds = transformedOffers.map(offer => offer.gameId);

      await this.changeStatusToExpiredByGameId(receivedGameIds, 'Notik');

      for (const offerData of transformedOffers) {
        await this.createOrUpdate(offerData);
      }

    } catch (error) {
      console.log(error);
      throw new Error('Error when receiving and saving Notik offers: ' + error.message);
    } finally {
      this.isFetchingNotik = false;
    }
  }


  @Cron(CronExpression.EVERY_5_HOURS)
  async calculatePopularity(): Promise<void> {
    const aggregation = await this.userOfferService.getOfferUserCounts();
    if (aggregation.length === 0) {
      return;
    }
    const maxCount = aggregation[0].count;
    const cases: string[] = [];
    const ids: string[] = [];

    aggregation.forEach(item => {
      const percentage = (item.count / maxCount) * 100;
      let popularity = 3;
      if (percentage >= 70) popularity = 5;
      else if (percentage >= 50) popularity = 4;

      cases.push(`WHEN id = '${item.offerId}' THEN ${popularity}`);
      ids.push(item.offerId);
    });

    await this.offerRepository
      .createQueryBuilder()
      .update()
      .set({
        popularity: () => `CASE ${cases.join(' ')} ELSE popularity END`,
      })
      .whereInIds(ids)
      .execute();
  }
}

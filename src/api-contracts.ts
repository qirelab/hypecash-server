import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { ApiProperty } from '@nestjs/swagger';
import { User as UserMe } from './modules/user/types/user.type';

const c = initContract();

export const authContract = c.router(
  {
    login: {
      method: 'POST',
      path: '/login',
      body: z.object({
        referral: z.string().nullable(),
      }),
      headers: z.object({
        authorization: z.string().startsWith('Bearer '),
      }),
      strictStatusCodes: true,
      responses: {
        200: c.type<UserMe>(),
        400: c.type<{ message: string }>(),
        401: c.type<{ message: string }>(),
        404: c.type<{ message: string }>(),
        500: c.type<{ message: string }>(),
      },
    },
    me: {
      method: 'GET',
      path: '/me',
      strictStatusCodes: true,
      responses: {
        200: c.type<{ user: UserMe | null; message: string }>(),
        403: c.type<{ message: string }>(),
        404: c.type<{ message: string }>(),
        500: c.type<{ message: string }>(),
      },
    },
    logout: {
      method: 'POST',
      path: '/logout',
      body: c.type<null>(),
      strictStatusCodes: true,
      responses: {
        200: c.type<null>(),
        400: c.type<{ message: string }>(),
        401: c.type<{ message: string }>(),
        404: c.type<{ message: string }>(),
        500: c.type<{ message: string }>(),
      },
    },
  },
  {
    pathPrefix: '/auth',
  },
);

export class PaginationMetaDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  offset: number;
}

export class PaginatedResponse<T> {
  @ApiProperty()
  data: T[];
  @ApiProperty()
  meta: PaginationMetaDto;
}
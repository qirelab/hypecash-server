import { Controller, Post, Body, Req, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';
import { FirebaseAuthGuard, ReqWithUser } from '@/modules/auth/guards/firebase-auth.guard';
import { BonusCodeService } from './bonus-code.service';
import { ApplyBonusCodeDto } from './dtos/apply-bonus-code.dto';
import { ApplyBonusCodeResponseDto } from './dtos/apply-bonus-code-response.dto';

@Controller('bonus-codes')
@ApiTags('Bonus Codes')
export class BonusCodeController {
  constructor(
    @InjectDataSource('postgres')
    private dataSource: DataSource,
    private readonly bonusCodeService: BonusCodeService,

  ) {}

  @Post('apply')
  @UseGuards(FirebaseAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apply bonus code' })
  @ApiResponse({
    status: 200,
    description: 'Bonus code applied successfully',
    type: ApplyBonusCodeResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Bonus code not found' })
  @ApiResponse({ status: 400, description: 'Invalid bonus code or already used' })
  @ApiResponse({ status: 409, description: 'Bonus code already used by this user' })
  async applyBonusCode(
    @Req() req: ReqWithUser,
    @Body() body: ApplyBonusCodeDto,
  ): Promise<ApplyBonusCodeResponseDto> {
    const { uid } = req.user;
    const { bonusAmount } = await this.dataSource.manager.transaction(async (manager) => {
      return await this.bonusCodeService.applyBonusCode(uid, body.code, manager);
    });

    return {
      success: true,
      bonusAmount,
    };
  }
}



import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { RankingService } from './ranking.service';
import { CreateScoreDto } from './dto/create-score.dto';

@Controller('ranking')
export class RankingController {
  constructor(private readonly rankingService: RankingService) {}

  @Post()
  async addScore(@Body() dto: CreateScoreDto) {
    const entry = await this.rankingService.addScore(
      dto.playerName,
      dto.correctCount,
      dto.totalAttempts,
      dto.accuracy,
      dto.mode,
      dto.userId,
    );
    return {
      code: 200,
      msg: 'success',
      data: entry,
    };
  }

  @Get()
  async getTopScores(
    @Query('limit') limit?: string,
    @Query('mode') mode?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const scores = await this.rankingService.getTopScores(parsedLimit, mode);
    return {
      code: 200,
      msg: 'success',
      data: scores,
    };
  }
}

import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { RankingService } from './ranking.service';
import { CreateScoreDto } from './dto/create-score.dto';

@Controller('ranking')
export class RankingController {
  constructor(private readonly rankingService: RankingService) {}

  @Post()
  addScore(@Body() dto: CreateScoreDto) {
    const entry = this.rankingService.addScore(
      dto.playerName,
      dto.correctCount,
      dto.totalAttempts,
      dto.accuracy,
      dto.mode,
    );
    return {
      code: 200,
      msg: 'success',
      data: entry,
    };
  }

  @Get()
  getTopScores(@Query('limit') limit?: string, @Query('mode') mode?: string) {
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const scores = this.rankingService.getTopScores(parsedLimit, mode);
    return {
      code: 200,
      msg: 'success',
      data: scores,
    };
  }
}

import { Injectable } from '@nestjs/common';
import { StorageService } from '@/storage/storage.service';
import { ScoreEntry } from './interfaces/score-entry.interface';

@Injectable()
export class RankingService {
  constructor(private storageService: StorageService) {}

  async addScore(
    playerName: string,
    correctCount: number,
    totalAttempts: number,
    accuracy: number,
    mode: string,
    userId?: number,
  ): Promise<ScoreEntry> {
    const entry = await this.storageService.addScore({
      userId: userId || null,
      playerName,
      correctCount,
      totalAttempts,
      accuracy,
      mode,
    });

    return {
      id: entry.id,
      playerName: entry.playerName,
      userId: entry.userId || undefined,
      correctCount: entry.correctCount,
      totalAttempts: entry.totalAttempts,
      accuracy: entry.accuracy,
      mode: entry.mode,
      createdAt: entry.createdAt,
    };
  }

  async getTopScores(limit: number = 10, mode?: string): Promise<ScoreEntry[]> {
    const rows = await this.storageService.getTopScores(limit, mode);

    return rows.map((entry) => ({
      id: entry.id,
      playerName: entry.playerName,
      userId: entry.userId || undefined,
      correctCount: entry.correctCount,
      totalAttempts: entry.totalAttempts,
      accuracy: entry.accuracy,
      mode: entry.mode,
      createdAt: entry.createdAt,
    }));
  }
}

import { Injectable } from '@nestjs/common';
import { ScoreEntry } from './interfaces/score-entry.interface';

@Injectable()
export class RankingService {
  private scores: ScoreEntry[] = [];

  addScore(playerName: string, correctCount: number, totalAttempts: number, accuracy: number, mode: string): ScoreEntry {
    const entry: ScoreEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      playerName,
      correctCount,
      totalAttempts,
      accuracy,
      mode,
      createdAt: new Date().toISOString(),
    };
    this.scores.push(entry);
    // 按 correctCount 降序排列
    this.scores.sort((a, b) => b.correctCount - a.correctCount);
    return entry;
  }

  getTopScores(limit: number = 10, mode?: string): ScoreEntry[] {
    let filtered = this.scores;
    if (mode) {
      filtered = filtered.filter((s) => s.mode === mode);
    }
    return filtered.slice(0, limit);
  }
}

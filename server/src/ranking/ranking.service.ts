import { Injectable, Inject } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DRIZZLE } from '@/database/database.module';
import { scores, users } from '@/database/schema';
import { ScoreEntry } from './interfaces/score-entry.interface';

@Injectable()
export class RankingService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async addScore(
    playerName: string,
    correctCount: number,
    totalAttempts: number,
    accuracy: number,
    mode: string,
    userId?: number,
  ): Promise<ScoreEntry> {
    const [entry] = await this.db
      .insert(scores)
      .values({
        userId: userId || null,
        playerName,
        correctCount,
        totalAttempts,
        accuracy,
        mode,
      })
      .returning();

    return {
      id: entry.id,
      playerName: entry.playerName,
      userId: entry.userId || undefined,
      correctCount: entry.correctCount,
      totalAttempts: entry.totalAttempts,
      accuracy: entry.accuracy,
      mode: entry.mode,
      createdAt: entry.createdAt?.toISOString?.() || new Date().toISOString(),
    };
  }

  async getTopScores(limit: number = 10, mode?: string): Promise<ScoreEntry[]> {
    let query = this.db
      .select()
      .from(scores)
      .orderBy(desc(scores.correctCount))
      .limit(limit);

    if (mode) {
      query = query.where(eq(scores.mode, mode));
    }

    const rows = await query;

    return rows.map((entry: any) => ({
      id: entry.id,
      playerName: entry.playerName,
      userId: entry.userId || undefined,
      correctCount: entry.correctCount,
      totalAttempts: entry.totalAttempts,
      accuracy: entry.accuracy,
      mode: entry.mode,
      createdAt: entry.createdAt?.toISOString?.() || new Date().toISOString(),
    }));
  }
}

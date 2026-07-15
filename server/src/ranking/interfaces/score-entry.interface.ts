export interface ScoreEntry {
  id: string | number;
  playerName: string;
  userId?: number;
  correctCount: number;
  totalAttempts: number;
  accuracy: number;
  mode: string;
  createdAt: string;
}

export class CreateScoreDto {
  playerName: string;
  correctCount: number;
  totalAttempts: number;
  accuracy: number;
  mode: string;
  userId?: number;
}

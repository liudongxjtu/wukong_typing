import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export interface UserRecord {
  id: number;
  openid: string;
  nickname: string;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
}

interface ScoreRecord {
  id: number;
  userId: number | null;
  playerName: string;
  correctCount: number;
  totalAttempts: number;
  accuracy: number;
  mode: string;
  createdAt: string;
}

interface JsonFile<T> {
  nextId: number;
  records: T[];
}

@Injectable()
export class StorageService implements OnModuleInit {
  private dataDir: string;
  private locks = new Map<string, Promise<unknown>>();

  constructor() {
    this.dataDir = process.env.DATA_DIR
      ? path.resolve(process.env.DATA_DIR)
      : path.resolve(process.cwd(), 'data');
  }

  onModuleInit(): void {
    this.ensureDirectories();
    this.ensureFile<UserRecord>('users.json');
    this.ensureFile<ScoreRecord>('scores.json');
  }

  // ============================================================
  // Internal helpers
  // ============================================================

  private ensureDirectories(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private ensureFile<T>(filename: string): void {
    const filePath = path.join(this.dataDir, filename);
    if (!fs.existsSync(filePath)) {
      const initial: JsonFile<T> = { nextId: 1, records: [] };
      fs.writeFileSync(filePath, JSON.stringify(initial, null, 2));
    }
  }

  /**
   * Serialise all operations on a given file through a promise chain.
   * Every operation waits for the previous one to settle before it runs,
   * which prevents lost-update races.
   */
  private async withLock<T>(
    file: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    const prev = this.locks.get(file) ?? Promise.resolve();
    const next = prev.catch(() => {}).then(() => fn());
    this.locks.set(file, next);
    return next;
  }

  private async readJsonFile<T>(filename: string): Promise<JsonFile<T>> {
    const filePath = path.join(this.dataDir, filename);
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return JSON.parse(content) as JsonFile<T>;
  }

  private async writeJsonFile<T>(
    filename: string,
    data: JsonFile<T>,
  ): Promise<void> {
    const filePath = path.join(this.dataDir, filename);
    await fs.promises.writeFile(
      filePath,
      JSON.stringify(data, null, 2),
      'utf-8',
    );
  }

  // ============================================================
  // User operations
  // ============================================================

  async findUserByOpenid(openid: string): Promise<UserRecord | null> {
    return this.withLock('users.json', async () => {
      const data = await this.readJsonFile<UserRecord>('users.json');
      return data.records.find((r) => r.openid === openid) ?? null;
    });
  }

  async createUser(openid: string): Promise<UserRecord> {
    return this.withLock('users.json', async () => {
      const data = await this.readJsonFile<UserRecord>('users.json');
      const now = new Date().toISOString();
      const user: UserRecord = {
        id: data.nextId,
        openid,
        nickname: '',
        avatarUrl: '',
        createdAt: now,
        updatedAt: now,
      };
      data.records.push(user);
      data.nextId++;
      await this.writeJsonFile('users.json', data);
      return user;
    });
  }

  async updateUser(
    id: number,
    updates: Partial<Pick<UserRecord, 'nickname' | 'avatarUrl' | 'updatedAt'>>,
  ): Promise<UserRecord | null> {
    return this.withLock('users.json', async () => {
      const data = await this.readJsonFile<UserRecord>('users.json');
      const index = data.records.findIndex((r) => r.id === id);
      if (index === -1) return null;
      data.records[index] = { ...data.records[index], ...updates };
      await this.writeJsonFile('users.json', data);
      return data.records[index];
    });
  }

  async findUserById(id: number): Promise<UserRecord | null> {
    return this.withLock('users.json', async () => {
      const data = await this.readJsonFile<UserRecord>('users.json');
      return data.records.find((r) => r.id === id) ?? null;
    });
  }

  // ============================================================
  // Score operations
  // ============================================================

  async addScore(
    entry: Omit<ScoreRecord, 'id' | 'createdAt'>,
  ): Promise<ScoreRecord> {
    return this.withLock('scores.json', async () => {
      const data = await this.readJsonFile<ScoreRecord>('scores.json');
      const record: ScoreRecord = {
        id: data.nextId,
        ...entry,
        createdAt: new Date().toISOString(),
      };
      data.records.push(record);
      data.nextId++;
      await this.writeJsonFile('scores.json', data);
      return record;
    });
  }

  async getTopScores(
    limit: number = 10,
    mode?: string,
  ): Promise<ScoreRecord[]> {
    return this.withLock('scores.json', async () => {
      const data = await this.readJsonFile<ScoreRecord>('scores.json');
      let filtered = data.records;
      if (mode) {
        filtered = filtered.filter((r) => r.mode === mode);
      }
      filtered.sort((a, b) => {
        if (a.correctCount !== b.correctCount)
          return b.correctCount - a.correctCount;
        return b.id - a.id;
      });
      return filtered.slice(0, limit);
    });
  }
}

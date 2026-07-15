import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import { DRIZZLE } from '@/database/database.module';
import { users } from '@/database/schema';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private db: any,
    private jwtService: JwtService,
  ) {}

  async login(code: string) {
    let openid: string;

    // Dev mode: if no WeChat secret configured or code starts with dev_, use mock
    const appSecret = process.env.WECHAT_APP_SECRET || '';
    if (!appSecret || code.startsWith('dev_')) {
      openid = `dev_${code.replace(/^dev_/, '')}`;
    } else {
      // Production: call WeChat jscode2session
      const appId = process.env.WECHAT_APP_ID || 'wx740051dad3161225';
      const url = 'https://api.weixin.qq.com/sns/jscode2session';
      const params = new URLSearchParams({
        appid: appId,
        secret: appSecret,
        js_code: code,
        grant_type: 'authorization_code',
      });

      try {
        const res = await fetch(`${url}?${params}`);
        const data = await res.json();

        if (data.errcode) {
          throw new UnauthorizedException(
            `WeChat login failed: ${data.errmsg || 'unknown error'}`,
          );
        }
        openid = data.openid;
      } catch (err) {
        if (err instanceof UnauthorizedException) throw err;
        throw new UnauthorizedException('WeChat code2session failed');
      }
    }

    // 2. Upsert user
    const existing = await this.db
      .select()
      .from(users)
      .where(eq(users.openid, openid))
      .limit(1);

    let user: any;
    if (existing.length > 0) {
      user = existing[0];
    } else {
      const [newUser] = await this.db
        .insert(users)
        .values({ openid })
        .returning();
      user = newUser;
    }

    // 3. Sign JWT
    const payload = { userId: user.id, openid: user.openid };
    const token = this.jwtService.sign(payload);

    return {
      token,
      user: {
        id: user.id,
        nickname: user.nickname || '',
        avatarUrl: user.avatarUrl || '',
      },
    };
  }

  async updateProfile(
    userId: number,
    nickname?: string,
    avatarUrl?: string,
  ) {
    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (nickname !== undefined) updateData.nickname = nickname;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

    const [updated] = await this.db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async getUser(userId: number) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return user || null;
  }
}

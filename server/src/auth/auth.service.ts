import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { StorageService } from '@/storage/storage.service';

@Injectable()
export class AuthService {
  constructor(
    private storageService: StorageService,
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
    let user = await this.storageService.findUserByOpenid(openid);
    if (!user) {
      user = await this.storageService.createUser(openid);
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
    const updateData: Record<string, any> = { updatedAt: new Date().toISOString() };
    if (nickname !== undefined) updateData.nickname = nickname;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

    const updated = await this.storageService.updateUser(userId, updateData);
    return updated;
  }

  async getUser(userId: number) {
    return this.storageService.findUserById(userId);
  }
}

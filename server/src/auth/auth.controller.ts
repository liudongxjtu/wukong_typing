import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() dto: LoginDto) {
    const result = await this.authService.login(dto.code);
    return { code: 200, msg: 'success', data: result };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@CurrentUser() user: { userId: number }) {
    const profile = await this.authService.getUser(user.userId);
    if (!profile) {
      return { code: 404, msg: 'User not found', data: null };
    }
    return {
      code: 200,
      msg: 'success',
      data: {
        id: profile.id,
        nickname: profile.nickname || '',
        avatarUrl: profile.avatarUrl || '',
      },
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('profile')
  async updateProfile(
    @CurrentUser() user: { userId: number },
    @Body() dto: UpdateProfileDto,
  ) {
    const updated = await this.authService.updateProfile(
      user.userId,
      dto.nickname,
      dto.avatarUrl,
    );
    return { code: 200, msg: 'success', data: updated };
  }
}

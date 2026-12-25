import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ChangePasswordDto, LoginDto, ProfileDto, RegisterDto } from './auth.dto.js';
import { CurrentUser, Public } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { UserEntity } from './user.entity.js';

/** Counts tries for one account, so changing address does not give more guesses. */
const account = (req: Record<string, any>) =>
  String(req.body?.email ?? req.user?.id ?? req.ip)
    .trim()
    .toLowerCase();
const fewTries = () => Throttle({ default: { limit: 8, ttl: 5 * 60_000, getTracker: account } });

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @fewTries()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @fewTries()
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  me(@CurrentUser() user: UserEntity) {
    return user;
  }

  @Patch('me')
  update(@CurrentUser() user: UserEntity, @Body() dto: ProfileDto) {
    return this.auth.update(user, dto);
  }

  @fewTries()
  @HttpCode(204)
  @Post('me/password')
  changePassword(@CurrentUser() user: UserEntity, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(user, dto);
  }
}

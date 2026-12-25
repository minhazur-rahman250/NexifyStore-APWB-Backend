import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import { Role, UserEntity } from './user.entity.js';

/** Opens one route to everyone. Every other route needs a signed-in user. */
export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<{ user: UserEntity }>().user,
);

/**
 * Runs before every route. The account is read from the database each time,
 * so suspending someone works at once and not when their token expires.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
  ) {}

  async canActivate(context: ExecutionContext) {
    const places = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', places)) return true;
    const request = context.switchToHttp().getRequest<Request & { user?: UserEntity }>();
    const [kind, token] = request.headers.authorization?.split(' ') ?? [];
    if (kind !== 'Bearer' || !token) throw new UnauthorizedException('Sign in first');
    let id: string;
    try {
      id = (await this.jwt.verifyAsync<{ sub: string }>(token)).sub;
    } catch {
      throw new UnauthorizedException('Your session has ended. Sign in again.');
    }
    const user = await this.users.findOneBy({ id });
    if (user?.status !== 'active') throw new UnauthorizedException('This account is not active');
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', places);
    if (roles && !roles.includes(user.role)) throw new ForbiddenException('Your account cannot do this');
    request.user = user;
    return true;
  }
}

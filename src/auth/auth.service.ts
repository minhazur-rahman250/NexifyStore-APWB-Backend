import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { ChangePasswordDto, LoginDto, ProfileDto, RegisterDto } from './auth.dto.js';
import { MailService } from './mail.service.js';
import { UserEntity } from './user.entity.js';

export const hash = (password: string) => bcrypt.hash(password, 12);
/** Compared against when the email is unknown, so both answers take the same time. */
const nobody = hash('nobody has this password');

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const status = dto.role === 'buyer' ? ('active' as const) : ('pending' as const);
    const password = await hash(dto.password);
    try {
      // Fields are named one by one, so a request can never set its own status.
      await this.users.insert({
        fullName: dto.fullName,
        email: dto.email,
        password,
        phone: dto.phone,
        address: dto.address,
        role: dto.role,
        status,
      });
    } catch (e) {
      if ((e as { code?: string }).code === '23505')
        throw new ConflictException('This email already has an account');
      throw e;
    }
    this.mail.welcome(dto.email, dto.fullName, status === 'pending');
    return { status };
  }

  async login(dto: LoginDto) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.email = :email', { email: dto.email })
      .getOne();
    const right = await bcrypt.compare(dto.password, user?.password ?? (await nobody));
    if (!user || !right) throw new UnauthorizedException('The email or password is wrong');
    if (user.status === 'pending')
      throw new UnauthorizedException('An administrator has not approved this account yet');
    if (user.status !== 'active') throw new UnauthorizedException('This account is not active');
    return {
      accessToken: await this.jwt.signAsync({ sub: user.id }),
      user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role },
    };
  }

  async update(user: UserEntity, dto: ProfileDto) {
    return this.users.save(Object.assign(user, dto));
  }

  async changePassword(user: UserEntity, dto: ChangePasswordDto) {
    const { password } = await this.users.findOneOrFail({
      where: { id: user.id },
      select: { id: true, password: true },
    });
    if (!(await bcrypt.compare(dto.current, password)))
      throw new BadRequestException('Your current password is wrong');
    await this.users.update(user.id, { password: await hash(dto.next) });
  }
}

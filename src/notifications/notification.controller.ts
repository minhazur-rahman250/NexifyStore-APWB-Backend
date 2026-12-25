import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CurrentUser } from '../auth/auth.guard.js';
import { UserEntity } from '../auth/user.entity.js';
import { NotificationEntity } from './notification.entity.js';

@Controller('notifications')
export class NotificationController {
  constructor(@InjectRepository(NotificationEntity) private readonly notes: Repository<NotificationEntity>) {}

  @Get()
  async findMine(@CurrentUser() user: UserEntity) {
    const mine = { user: { id: user.id } };
    return {
      data: await this.notes.find({ where: mine, order: { id: 'DESC' }, take: 50 }),
      unread: await this.notes.countBy({ ...mine, read: false }),
    };
  }

  @HttpCode(204)
  @Post('read')
  async readAll(@CurrentUser() user: UserEntity) {
    await this.notes.update({ user: { id: user.id }, read: false }, { read: true });
  }
}

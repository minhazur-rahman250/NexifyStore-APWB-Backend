import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/auth.guard.js';
import { UserEntity } from '../auth/user.entity.js';
import { PageDto } from '../common/page.dto.js';
import { CheckoutDto, MoveOrderDto } from './order.dto.js';
import { OrderService } from './order.service.js';

@Controller('orders')
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @Roles('buyer')
  @Post()
  checkout(@CurrentUser() buyer: UserEntity, @Body() dto: CheckoutDto) {
    return this.orders.checkout(buyer, dto);
  }

  @Roles('buyer', 'seller', 'admin')
  @Get()
  findAll(@CurrentUser() user: UserEntity, @Query() { page }: PageDto) {
    return this.orders.findAll(user, page);
  }

  @Roles('buyer', 'seller', 'admin')
  @Get(':id')
  findOne(@CurrentUser() user: UserEntity, @Param('id', ParseIntPipe) id: number) {
    return this.orders.findOne(user, id);
  }

  @Roles('buyer', 'seller')
  @Patch(':id')
  move(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) id: number,
    @Body() { status }: MoveOrderDto,
  ) {
    return this.orders.move(user, id, status);
  }
}

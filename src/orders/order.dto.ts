import { PickType, PartialType } from '@nestjs/mapped-types';
import { IsIn } from 'class-validator';
import { RegisterDto } from '../auth/auth.dto.js';
import { ORDER_STATUSES, type OrderStatus } from './order.entity.js';

/** Deliver somewhere else than the address in the profile. Prices and totals are never read from a request. */
export class CheckoutDto extends PartialType(PickType(RegisterDto, ['address', 'phone'] as const)) {}

export class MoveOrderDto {
  @IsIn(ORDER_STATUSES)
  status: OrderStatus;
}

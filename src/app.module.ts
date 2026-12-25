import { Controller, Get, Inject, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AdminController } from './admin/admin.controller.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthGuard, Public } from './auth/auth.guard.js';
import { AuthService } from './auth/auth.service.js';
import { MailService } from './auth/mail.service.js';
import { CartController } from './cart/cart.controller.js';
import { CategoryController } from './category/category.controller.js';
import type { Config } from './common/config.js';
import { databaseOptions, entities } from './common/database.js';
import { SeedService } from './common/seed.service.js';
import { NotificationController } from './notifications/notification.controller.js';
import { OrderController } from './orders/order.controller.js';
import { OrderService } from './orders/order.service.js';
import { ProductController } from './products/product.controller.js';
import { ProductService } from './products/product.service.js';
import { ReviewController } from './review/review.controller.js';
import { SupplierController } from './supplier/supplier.controller.js';

@Public()
@Controller('health')
class HealthController {
  constructor(@Inject(DataSource) private readonly db: DataSource) {}
  @Get()
  async check() {
    await this.db.query('SELECT 1');
    return { ok: true };
  }
}

@Module({})
export class AppModule {
  static with(config: Config, databaseFolder?: string) {
    return {
      module: AppModule,
      imports: [
        TypeOrmModule.forRootAsync({ useFactory: () => databaseOptions(config, databaseFolder) }),
        TypeOrmModule.forFeature(entities),
        JwtModule.register({
          secret: config.jwtSecret,
          signOptions: { expiresIn: '8h', algorithm: 'HS256' },
          verifyOptions: { algorithms: ['HS256'] },
        }),
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 600 }]),
      ],
      controllers: [
        HealthController,
        AuthController,
        CategoryController,
        ProductController,
        ReviewController,
        CartController,
        OrderController,
        SupplierController,
        NotificationController,
        AdminController,
      ],
      providers: [
        { provide: 'CONFIG', useValue: config },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        AuthService,
        MailService,
        ProductService,
        OrderService,
        SeedService,
      ],
    };
  }
}

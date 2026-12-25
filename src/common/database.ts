import type { DataSourceOptions } from 'typeorm';
import { CartEntity, CartItemEntity } from '../cart/cart.entity.js';
import { CategoryEntity } from '../category/category.entity.js';
import { AdminActionLogEntity } from '../admin/admin-action-log.entity.js';
import { NotificationEntity } from '../notifications/notification.entity.js';
import { OrderEntity, OrderItemEntity, TransactionEntity } from '../orders/order.entity.js';
import { ProductEntity } from '../products/product.entity.js';
import { ReviewEntity } from '../review/review.entity.js';
import { SupplierStockEntity } from '../supplier/supplier-stock.entity.js';
import { UserEntity } from '../auth/user.entity.js';
import { Schema1800000000000 } from '../migrations/1800000000000-schema.js';
import type { Config } from './config.js';

export const entities = [
  UserEntity,
  AdminActionLogEntity,
  CategoryEntity,
  ProductEntity,
  CartEntity,
  CartItemEntity,
  OrderEntity,
  OrderItemEntity,
  TransactionEntity,
  ReviewEntity,
  SupplierStockEntity,
  NotificationEntity,
];

/** A small PostgreSQL inside Node, so the shop can be tried without installing a database. */
async function builtIn(folder?: string) {
  const [{ PGlite }, { PGLiteSocketServer }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('@electric-sql/pglite-socket'),
  ]);
  const db = await PGlite.create(folder);
  const server = new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1' });
  const port = new Promise<number>((done) =>
    server.addEventListener('listening', (e) => done((e as CustomEvent<{ port: number }>).detail.port)),
  );
  await server.start();
  return `postgres://postgres:postgres@127.0.0.1:${await port}/postgres`;
}

export async function databaseOptions(
  config: Pick<Config, 'databaseUrl' | 'databaseSsl'>,
  folder?: string,
): Promise<DataSourceOptions> {
  return {
    type: 'postgres',
    url: config.databaseUrl ?? (await builtIn(folder)),
    ssl: config.databaseSsl,
    entities,
    migrations: [Schema1800000000000],
    migrationsRun: true,
    synchronize: false,
    // gen_random_uuid() is part of PostgreSQL, so no extension is needed.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    // The built-in database has one connection.
    extra: config.databaseUrl ? { max: 10 } : { max: 1 },
  };
}

import type { MigrationInterface, QueryRunner } from 'typeorm';

const up = [
  "CREATE TYPE \"public\".\"users_role_enum\" AS ENUM('admin', 'seller', 'buyer', 'supplier')",
  "CREATE TYPE \"public\".\"users_status_enum\" AS ENUM('pending', 'active', 'inactive')",
  'CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "fullName" character varying(100) NOT NULL, "email" character varying(254) NOT NULL, "password" character varying NOT NULL, "phone" character varying(20) NOT NULL, "address" character varying(300) NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT \'buyer\', "status" "public"."users_status_enum" NOT NULL DEFAULT \'pending\', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))',
  'CREATE TABLE "categories" ("id" SERIAL NOT NULL, "name" character varying(60) NOT NULL, "description" character varying(300) NOT NULL DEFAULT \'\', CONSTRAINT "UQ_8b0be371d28245da6e4f4b61878" UNIQUE ("name"), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))',
  'CREATE TABLE "products" ("id" SERIAL NOT NULL, "name" character varying(120) NOT NULL, "price" numeric(12,2) NOT NULL, "stock" integer NOT NULL, "description" character varying(2000) NOT NULL, "madeOf" character varying(160) NOT NULL, "afterUse" character varying(160) NOT NULL, "picture" character varying(20) NOT NULL, "archived" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "category_id" integer NOT NULL, "seller_id" uuid NOT NULL, CONSTRAINT "CHK_ba339f178553051542254ef21d" CHECK ("price" > 0), CONSTRAINT "CHK_1f5ec29fd762bd3d512d5a0434" CHECK ("stock" >= 0), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))',
  'CREATE INDEX "IDX_9a5f6868c96e0069e699f33e12" ON "products"  ("category_id") ',
  'CREATE INDEX "IDX_425ee27c69d6b8adc5d6475dcf" ON "products"  ("seller_id") ',
  'CREATE TABLE "carts" ("id" SERIAL NOT NULL, "buyer_id" uuid NOT NULL, CONSTRAINT "REL_eef2fb4d1af19f8cd8a7a069fc" UNIQUE ("buyer_id"), CONSTRAINT "PK_b5f695a59f5ebb50af3c8160816" PRIMARY KEY ("id"))',
  'CREATE TABLE "cart_items" ("id" SERIAL NOT NULL, "quantity" integer NOT NULL, "cart_id" integer NOT NULL, "product_id" integer NOT NULL, CONSTRAINT "UQ_dba960dbfd8636893d3c7acb18d" UNIQUE ("cart_id", "product_id"), CONSTRAINT "CHK_66dd42f2aee15437b7ec8caf99" CHECK ("quantity" > 0), CONSTRAINT "PK_6fccf5ec03c172d27a28a82928b" PRIMARY KEY ("id"))',
  "CREATE TYPE \"public\".\"admin_action_logs_action_enum\" AS ENUM('Approve', 'Suspend', 'Reject', 'Warn', 'Delete', 'Ban')",
  'CREATE TABLE "admin_action_logs" ("id" SERIAL NOT NULL, "action" "public"."admin_action_logs_action_enum" NOT NULL, "comment" character varying(500) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "admin_id" uuid NOT NULL, "target_user_id" uuid NOT NULL, CONSTRAINT "PK_1cbd6d5a6c8cc626adaa7655bc4" PRIMARY KEY ("id"))',
  'CREATE TABLE "notifications" ("id" SERIAL NOT NULL, "title" character varying(120) NOT NULL, "message" character varying(600) NOT NULL, "read" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))',
  'CREATE INDEX "IDX_9a8a82462cab47c73d25f49261" ON "notifications"  ("user_id") ',
  "CREATE TYPE \"public\".\"orders_status_enum\" AS ENUM('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')",
  'CREATE TABLE "orders" ("id" SERIAL NOT NULL, "totalAmount" numeric(14,2) NOT NULL, "deliverTo" character varying(300) NOT NULL, "phone" character varying(20) NOT NULL, "status" "public"."orders_status_enum" NOT NULL DEFAULT \'Pending\', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "buyer_id" uuid NOT NULL, "seller_id" uuid NOT NULL, CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id"))',
  'CREATE INDEX "IDX_5e90e93d0e036c3fadbaefa4d0" ON "orders"  ("buyer_id") ',
  'CREATE INDEX "IDX_ef6710c78c6fbc26d1ba58268a" ON "orders"  ("seller_id") ',
  'CREATE TABLE "order_items" ("id" SERIAL NOT NULL, "name" character varying(120) NOT NULL, "picture" character varying(20) NOT NULL, "price" numeric(12,2) NOT NULL, "quantity" integer NOT NULL, "order_id" integer NOT NULL, "product_id" integer NOT NULL, CONSTRAINT "CHK_b3b6503b13c66d4e90598ad46d" CHECK ("quantity" > 0), CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id"))',
  'CREATE INDEX "IDX_145532db85752b29c57d2b7b1f" ON "order_items"  ("order_id") ',
  'CREATE INDEX "IDX_9263386c35b6b242540f9493b0" ON "order_items"  ("product_id") ',
  'CREATE TYPE "public"."transactions_paymentmethod_enum" AS ENUM(\'CashOnDelivery\')',
  "CREATE TYPE \"public\".\"transactions_status_enum\" AS ENUM('Pending', 'Success', 'Failed')",
  'CREATE TABLE "transactions" ("id" SERIAL NOT NULL, "amount" numeric(14,2) NOT NULL, "paymentMethod" "public"."transactions_paymentmethod_enum" NOT NULL DEFAULT \'CashOnDelivery\', "status" "public"."transactions_status_enum" NOT NULL DEFAULT \'Pending\', "order_id" integer NOT NULL, CONSTRAINT "REL_3cb0558ed36997f1d9ecc1118e" UNIQUE ("order_id"), CONSTRAINT "PK_a219afd8dd77ed80f5a862f1db9" PRIMARY KEY ("id"))',
  'CREATE TABLE "reviews" ("id" SERIAL NOT NULL, "rating" integer NOT NULL, "comment" character varying(1000) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "product_id" integer NOT NULL, "buyer_id" uuid NOT NULL, CONSTRAINT "UQ_6ef77fafd7fc660426e4963731e" UNIQUE ("product_id", "buyer_id"), CONSTRAINT "CHK_bea169942fbb3b86a5dc5df8f3" CHECK ("rating" BETWEEN 1 AND 5), CONSTRAINT "PK_231ae565c273ee700b283f15c1d" PRIMARY KEY ("id"))',
  "CREATE TYPE \"public\".\"supplier_stocks_status_enum\" AS ENUM('Offered', 'Accepted', 'Declined')",
  'CREATE TABLE "supplier_stocks" ("id" SERIAL NOT NULL, "quantity" integer NOT NULL, "price" numeric(12,2) NOT NULL, "status" "public"."supplier_stocks_status_enum" NOT NULL DEFAULT \'Offered\', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "supplier_id" uuid NOT NULL, "product_id" integer NOT NULL, CONSTRAINT "CHK_d5b2e16b54bfc67060fe7b815e" CHECK ("quantity" > 0), CONSTRAINT "PK_e69dfc334b0c324173d98aac8f5" PRIMARY KEY ("id"))',
  'CREATE INDEX "IDX_3dda3350b715be724ad1444973" ON "supplier_stocks"  ("supplier_id") ',
  'CREATE INDEX "IDX_e46626a0a53fc3969cdcba6454" ON "supplier_stocks"  ("product_id") ',
  'ALTER TABLE "products" ADD CONSTRAINT "FK_9a5f6868c96e0069e699f33e124" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "products" ADD CONSTRAINT "FK_425ee27c69d6b8adc5d6475dcfe" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "carts" ADD CONSTRAINT "FK_eef2fb4d1af19f8cd8a7a069fcf" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "cart_items" ADD CONSTRAINT "FK_6385a745d9e12a89b859bb25623" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "cart_items" ADD CONSTRAINT "FK_30e89257a105eab7648a35c7fce" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "admin_action_logs" ADD CONSTRAINT "FK_c8b8788b4ba8495a66b255650e9" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "admin_action_logs" ADD CONSTRAINT "FK_14b72210b40c1ba8870c9c36a28" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "notifications" ADD CONSTRAINT "FK_9a8a82462cab47c73d25f49261f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "orders" ADD CONSTRAINT "FK_5e90e93d0e036c3fadbaefa4d0a" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "orders" ADD CONSTRAINT "FK_ef6710c78c6fbc26d1ba58268ab" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "order_items" ADD CONSTRAINT "FK_145532db85752b29c57d2b7b1f1" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "order_items" ADD CONSTRAINT "FK_9263386c35b6b242540f9493b00" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "transactions" ADD CONSTRAINT "FK_3cb0558ed36997f1d9ecc1118e7" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "reviews" ADD CONSTRAINT "FK_9482e9567d8dcc2bc615981ef44" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "reviews" ADD CONSTRAINT "FK_fbde84e628534cdfba82c231c88" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "supplier_stocks" ADD CONSTRAINT "FK_3dda3350b715be724ad14449732" FOREIGN KEY ("supplier_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  'ALTER TABLE "supplier_stocks" ADD CONSTRAINT "FK_e46626a0a53fc3969cdcba64540" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
];

export class Schema1800000000000 implements MigrationInterface {
  name = 'Schema1800000000000';

  async up(db: QueryRunner) {
    for (const sql of up) await db.query(sql);
  }

  async down(): Promise<void> {
    throw new Error('This is the first version. Restore a backup instead.');
  }
}

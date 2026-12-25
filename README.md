# NexifyStore backend

The API of an online shop for eco-friendly products, with buyers, sellers, suppliers and an administrator. The first version was built by a team of four for a university course in 2025: Md Minhazur Rahman, Kazi Nazmus Sakib, Mehedi and Saif Ahmed. Version 2 (December 2026) closes its security holes and completes the shop.

Built with NestJS, TypeScript, TypeORM and PostgreSQL. The web app is in [NexifyStore-APWB-Frontend](https://github.com/minhazur-rahman250/NexifyStore-APWB-Frontend).

## Try it

You need Node.js 22 or later. No database is needed: without `DATABASE_URL`, the API uses a small one in `.data`.

```bash
npm install
cp .env.example .env     # then fill in JWT_SECRET and SEED_PASSWORD
npm run dev
```

The API runs at http://localhost:7000. `SEED_PASSWORD` adds invented sample accounts that all use that password: `buyer@nexify.test`, `seller@nexify.test`, `supplier@nexify.test` and `admin@nexify.test`.

To run it with PostgreSQL in Docker, put `POSTGRES_PASSWORD` and `JWT_SECRET` in `.env` and run `docker compose up --build`.

**If you used version 1:** the tables are different, so start with a new, empty database.

## Who can do what

| Role | Can |
|---|---|
| Visitor | See and search products, read reviews |
| Buyer | Keep a cart, order with cash on delivery, cancel before the seller starts, review what was delivered |
| Seller | Manage their own products, move their own orders, answer stock offers |
| Supplier | Offer stock to sellers |
| Administrator | Approve sellers and suppliers, suspend or delete accounts, manage categories. Every action is logged with a reason |

One cart can hold products from several sellers. Checkout then makes one order for each seller.

## Security

Every route needs a signed-in user unless it is marked `@Public()`.

| Version 1 | Now |
|---|---|
| Anyone could sign up as an administrator | The first one comes from the server's settings. Sellers and suppliers wait for approval |
| The admin area only checked that you were signed in | It checks the role, on every request, against the database |
| The database password and token secret were in the code | They come from the environment, and the API will not start with a weak secret |
| Buyers sent the price and the buyer's id | Both come from the server. Unknown fields are refused |
| Carts, orders and products had no owner check | You can reach only your own |
| ID card photos could be opened by anyone | ID cards are no longer collected |
| Two buyers could buy the same last piece | Stock moves inside a locked transaction, and the database refuses a stock below zero |

Not included: online payment (card, bKash and Nagad need a merchant account), email verification and password reset by email.

## Tests

```bash
npm test
```

The tests start the real API with a real database and try the attacks above. In CI they run on a PostgreSQL 17 server, and the Docker image is started and checked.

After changing an entity, `npm run migration:write` prints the SQL for a new migration. A test fails if the two do not match.

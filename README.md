# NexifyStore backend

The API of an online shop for eco-friendly products, with separate areas for buyers, sellers, suppliers and administrators. Built by a team of four.

Built with NestJS, TypeScript, TypeORM and PostgreSQL. The web app is in [NexifyStore-APWB-Frontend](https://github.com/minhazur-rahman250/NexifyStore-APWB-Frontend).

## Modules

| Module | Covers |
|---|---|
| `auth` | Sign-in with JWT, and access by role |
| `buyer`, `seller`, `supplier`, `admin` | The four user areas |
| `products`, `category`, `review` | The catalogue |
| `cart`, `orders`, `transactions` | Buying |
| `notifications` | Messages to users |

## Run it

You need Node.js 20 or later and a PostgreSQL database called `NexifyStore`. Set your database details in `src/app.module.ts`, then:

```bash
npm install
npm run start:dev
```

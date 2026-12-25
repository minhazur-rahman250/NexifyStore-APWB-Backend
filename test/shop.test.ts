import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/common/config.js';

const password = 'a-long-test-password';
const env = {
  JWT_SECRET: 'test-secret-test-secret-test-secret-1234',
  SEED_PASSWORD: password,
  DATABASE_URL: process.env.TEST_DATABASE_URL,
};
let app: NestExpressApplication, db: DataSource;
const token: Record<string, string> = {};
const http = () => request(app.getHttpServer());
/** Calls the API as one of the sample people, or as a visitor. */
const as = (who?: string) => {
  const send = (method: 'get' | 'post' | 'put' | 'patch' | 'delete') => (url: string, body?: object) => {
    const r = http()[method](url);
    if (who) r.set('Authorization', `Bearer ${token[who]}`);
    return r.send(body);
  };
  return {
    get: send('get'),
    post: send('post'),
    put: send('put'),
    patch: send('patch'),
    delete: send('delete'),
  };
};
const signIn = async (who: string, pass = password) =>
  http()
    .post('/auth/login')
    .send({ email: `${who}@nexify.test`, password: pass });
const product = async (name: string) =>
  (await as().get(`/products?search=${encodeURIComponent(name)}`)).body.data[0];
const stock = async (id: number) => (await as().get(`/products/${id}`)).body.stock;
const person = {
  fullName: 'New Person',
  password,
  phone: '01711111111',
  address: '12 Test Road, Dhaka',
};

before(async () => {
  app = await createApp(readConfig(env), undefined, true);
  await app.init();
  db = app.get(DataSource);
  for (const who of ['buyer', 'seller', 'seller2', 'supplier', 'admin']) {
    const r = await signIn(who);
    assert.equal(r.status, 200, who);
    token[who] = r.body.accessToken;
  }
  await http()
    .post('/auth/register')
    .send({ ...person, email: 'other@nexify.test', role: 'buyer' });
  token.other = (await signIn('other')).body.accessToken;
});
after(() => app.close());

test('refuses to start with unsafe settings', () => {
  assert.throws(() => readConfig({}), /JWT_SECRET/);
  assert.throws(() => readConfig({ JWT_SECRET: 'short' }), /JWT_SECRET/);
  const production = { NODE_ENV: 'production', JWT_SECRET: env.JWT_SECRET };
  assert.throws(() => readConfig(production), /DATABASE_URL/);
  assert.throws(() => readConfig({ ...production, DATABASE_URL: 'x', SEED_PASSWORD: 'x' }), /SEED_PASSWORD/);
});

test('the migrations match the entities', async () => {
  const { upQueries } = await db.driver.createSchemaBuilder().log();
  assert.deepEqual(
    upQueries.map((q) => q.query),
    [],
  );
});

test('nobody can sign up as an administrator or approve themselves', async () => {
  const base = { ...person, email: 'intruder@nexify.test' };
  assert.equal((await as().post('/auth/register', { ...base, role: 'admin' })).status, 400);
  assert.equal(
    (await as().post('/auth/register', { ...base, role: 'seller', status: 'active' })).status,
    400,
  );
  const seller = await as().post('/auth/register', { ...base, role: 'seller' });
  assert.deepEqual([seller.status, seller.body.status], [201, 'pending']);
  assert.equal((await signIn('intruder')).status, 401);
});

test('every private route refuses a visitor', async () => {
  const id = '00000000-0000-4000-8000-000000000000';
  const routes: ['get' | 'post' | 'put' | 'patch' | 'delete', string][] = [
    ['get', '/auth/me'],
    ['patch', '/auth/me'],
    ['post', '/auth/me/password'],
    ['get', '/products/mine'],
    ['post', '/products'],
    ['patch', '/products/1'],
    ['delete', '/products/1'],
    ['put', '/products/1/review'],
    ['post', '/categories'],
    ['patch', '/categories/1'],
    ['delete', '/categories/1'],
    ['get', '/cart'],
    ['put', '/cart/1'],
    ['delete', '/cart/1'],
    ['post', '/orders'],
    ['get', '/orders'],
    ['get', '/orders/1'],
    ['patch', '/orders/1'],
    ['get', '/offers'],
    ['post', '/offers'],
    ['patch', '/offers/1'],
    ['get', '/notifications'],
    ['post', '/notifications/read'],
    ['get', '/admin/stats'],
    ['get', '/admin/users'],
    ['get', '/admin/logs'],
    ['post', `/admin/users/${id}/actions`],
  ];
  for (const [method, url] of routes)
    assert.equal((await as()[method](url, {})).status, 401, `${method} ${url}`);
});

test('the administrator area is closed to every other role', async () => {
  for (const who of ['buyer', 'seller', 'supplier'])
    for (const url of ['/admin/stats', '/admin/users', '/admin/logs'])
      assert.equal((await as(who).get(url)).status, 403, `${who} ${url}`);
  assert.equal((await as('admin').get('/admin/stats')).status, 200);
});

test('forged and unsigned tokens are refused', async () => {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const { id } = (await as('admin').get('/auth/me')).body;
  const unsigned = `${part({ alg: 'none' })}.${part({ sub: id, exp: 9999999999 })}.`;
  // The secret that used to be in the public code.
  const { JwtService } = await import('@nestjs/jwt');
  const old = new JwtService({ secret: 'your-secret-key-change-this-in-production' }).sign({ sub: id });
  for (const t of [unsigned, old, 'x'])
    assert.equal((await http().get('/admin/stats').set('Authorization', `Bearer ${t}`)).status, 401);
});

test('no answer contains a password, and visitors see no contact details', async () => {
  const item = await product('Jute market bag');
  const open = JSON.stringify([
    (await as().get('/products')).body,
    (await as().get(`/products/${item.id}`)).body,
  ]);
  assert.doesNotMatch(open, /password|phone|address|@nexify/);
  assert.match(open, /"by":"Nadia"/);
  for (const url of ['/admin/users', '/admin/logs', '/auth/me'])
    assert.doesNotMatch(JSON.stringify((await as('admin').get(url)).body), /password|\$2b\$/);
});

test('search treats % and _ as plain letters', async () => {
  assert.equal((await as().get('/products?search=%25')).body.count, 0);
  assert.equal((await as().get("/products?search=' OR 1=1 --")).body.count, 0);
  assert.equal((await as().get('/products?search=jute')).body.count, 2);
  assert.equal((await as().get('/products?sort=price;drop')).status, 400);
});

test('a seller can change only their own products', async () => {
  const mine = await product('Jute market bag');
  assert.equal((await as('seller2').patch(`/products/${mine.id}`, { price: 1 })).status, 404);
  assert.equal((await as('seller2').delete(`/products/${mine.id}`)).status, 404);
  assert.equal((await as('buyer').patch(`/products/${mine.id}`, { price: 1 })).status, 403);
  assert.equal((await as('seller').patch(`/products/${mine.id}`, { price: -5 })).status, 400);
  assert.equal((await as('seller').patch(`/products/${mine.id}`, { sellerId: 'x' })).status, 400);
  assert.equal((await as('seller').patch(`/products/${mine.id}`, { price: 360 })).status, 200);
  assert.equal((await as().get(`/products/${mine.id}`)).body.price, 360);
});

test('checkout uses shop prices, splits by seller, and moves stock', async () => {
  const bag = await product('Jute market bag'),
    soap = await product('Neem bar soap');
  // The old API let the buyer name the price and the buyer.
  assert.equal((await as('buyer').put(`/cart/${bag.id}`, { quantity: 1, price: 1 })).status, 400);
  assert.equal((await as('buyer').put(`/cart/${bag.id}`, { quantity: 0 })).status, 400);
  await as('buyer').put(`/cart/${bag.id}`, { quantity: 2 });
  const cart = (await as('buyer').put(`/cart/${soap.id}`, { quantity: 3 })).body;
  assert.equal(cart.total, bag.price * 2 + soap.price * 3);
  assert.equal((await as('buyer').post('/orders', { totalAmount: 1 })).status, 400);
  const made = await as('buyer').post('/orders', { address: '7 Lake Road, Sylhet' });
  assert.equal(made.status, 201);
  assert.equal(made.body.orders.length, 2);
  assert.equal(await stock(bag.id), bag.stock - 2);
  assert.equal((await as('buyer').post('/orders', {})).status, 400, 'the cart is empty now');

  const orders = (await as('buyer').get('/orders')).body.data;
  const order = orders.find((o: any) => o.items[0].name === 'Jute market bag' && o.status === 'Pending');
  assert.deepEqual(
    [order.totalAmount, order.deliverTo, order.transaction.status],
    [bag.price * 2, '7 Lake Road, Sylhet', 'Pending'],
  );

  // Other people cannot see it or move it.
  for (const who of ['other', 'seller2']) {
    assert.equal((await as(who).get(`/orders/${order.id}`)).status, 404, who);
    assert.equal((await as(who).patch(`/orders/${order.id}`, { status: 'Cancelled' })).status, 404, who);
  }
  assert.equal((await as('supplier').get('/orders')).status, 403);

  // A buyer cannot call it delivered, and a seller cannot skip steps.
  assert.equal((await as('buyer').patch(`/orders/${order.id}`, { status: 'Delivered' })).status, 409);
  assert.equal((await as('seller').patch(`/orders/${order.id}`, { status: 'Delivered' })).status, 409);
  assert.equal(
    (await as('other').put(`/products/${bag.id}/review`, { rating: 1, comment: 'fake' })).status,
    403,
  );
  for (const status of ['Processing', 'Shipped', 'Delivered'])
    assert.equal((await as('seller').patch(`/orders/${order.id}`, { status })).body.status, status);
  assert.equal((await as('buyer').get(`/orders/${order.id}`)).body.transaction.status, 'Success');
  assert.equal((await as('buyer').patch(`/orders/${order.id}`, { status: 'Cancelled' })).status, 409);
  await as('buyer').put(`/products/${bag.id}/review`, { rating: 4, comment: 'Second review' });
  const { reviews } = (await as().get(`/products/${bag.id}`)).body;
  assert.deepEqual(
    reviews.map((r: any) => [r.rating, r.comment]),
    [[4, 'Second review']],
  );
});

test('a cancelled order gives the stock back once', async () => {
  const jar = await product('Recycled paper notebook');
  await as('other').put(`/cart/${jar.id}`, { quantity: 5 });
  const [id] = (await as('other').post('/orders', {})).body.orders;
  assert.equal(await stock(jar.id), jar.stock - 5);
  assert.equal((await as('other').patch(`/orders/${id}`, { status: 'Cancelled' })).status, 200);
  assert.equal((await as('other').patch(`/orders/${id}`, { status: 'Cancelled' })).status, 409);
  assert.equal(await stock(jar.id), jar.stock);
});

test('two buyers cannot buy the same last piece', async () => {
  const lamp = await product('Coconut shell lamp');
  await as('seller2').patch(`/products/${lamp.id}`, { stock: 1 });
  for (const who of ['buyer', 'other']) await as(who).put(`/cart/${lamp.id}`, { quantity: 1 });
  const answers = await Promise.all(['buyer', 'other'].map((who) => as(who).post('/orders', {})));
  assert.deepEqual(answers.map((a) => a.status).sort(), [201, 409]);
  assert.equal(await stock(lamp.id), 0);
  await Promise.all(['buyer', 'other'].map((who) => as(who).delete(`/cart/${lamp.id}`)));
});

test('a double click on checkout makes one order', async () => {
  const cup = await product('Clay tea cup');
  await as('buyer').put(`/cart/${cup.id}`, { quantity: 1 });
  const answers = await Promise.all([1, 2, 3].map(() => as('buyer').post('/orders', {})));
  assert.deepEqual(answers.map((a) => a.status).sort(), [201, 400, 400]);
  assert.equal(await stock(cup.id), cup.stock - 1);
});

test('a supplier offers stock and only that seller can accept it, once', async () => {
  const soap = await product('Neem bar soap');
  const { id } = (await as('supplier').post('/offers', { productId: soap.id, quantity: 40, price: 50 })).body;
  assert.equal((await as('seller').patch(`/offers/${id}`, { status: 'Accepted' })).status, 404);
  const answers = await Promise.all(
    [1, 2].map(() => as('seller2').patch(`/offers/${id}`, { status: 'Accepted' })),
  );
  assert.deepEqual(answers.map((a) => a.status).sort(), [200, 409]);
  assert.equal(await stock(soap.id), soap.stock + 40);
  assert.equal((await as('supplier').get('/notifications')).body.data[0].title, 'Offer accepted');
});

test('suspending a seller works at once and hides their products', async () => {
  const cloth = await product('Bamboo toothbrush');
  const { data } = (await as('admin').get('/admin/users?role=seller')).body;
  const id = data.find((u: any) => u.email === 'seller2@nexify.test').id;
  const act = (action: string) =>
    as('admin').post(`/admin/users/${id}/actions`, { action, comment: 'A test reason' });
  assert.equal((await as('admin').post(`/admin/users/${id}/actions`, { action: 'Suspend' })).status, 400);
  await as('buyer').put(`/cart/${cloth.id}`, { quantity: 1 });
  assert.equal((await act('Suspend')).status, 201);
  assert.equal((await as('seller2').get('/products/mine')).status, 401, 'the old token stops working');
  assert.equal((await as().get(`/products/${cloth.id}`)).status, 404);
  assert.equal((await as('buyer').post('/orders', {})).status, 409);
  assert.equal((await act('Suspend')).status, 409);
  await act('Approve');
  assert.equal((await as('seller2').get('/products/mine')).status, 200);
  await as('buyer').delete(`/cart/${cloth.id}`);
  assert.equal((await as('admin').get('/admin/logs')).body.data[0].action, 'Approve');
  const me = (await as('admin').get('/auth/me')).body.id;
  assert.equal(
    (await as('admin').post(`/admin/users/${me}/actions`, { action: 'Ban', comment: 'oops' })).status,
    403,
  );
});

test('deleting a person removes their details and keeps the order', async () => {
  const { data } = (await as('admin').get('/admin/users?role=buyer')).body;
  const id = data.find((u: any) => u.email === 'other@nexify.test').id;
  await as('admin').post(`/admin/users/${id}/actions`, { action: 'Delete', comment: 'They asked for it' });
  assert.equal((await signIn('other')).status, 401);
  const [row] = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  assert.deepEqual([row.fullName, row.phone, row.address, row.password], ['Deleted user', '', '', '!']);
  assert.ok((await db.query('SELECT count(*)::int AS n FROM orders WHERE buyer_id = $1', [id]))[0].n > 0);
});

test('guessing a password is stopped after a few tries', async () => {
  const tries = [];
  for (let i = 0; i < 10; i++) tries.push((await signIn('waiting', 'wrong-password')).status);
  assert.equal(tries[0], 401);
  assert.equal(tries.at(-1), 429);
  assert.equal((await signIn('supplier')).status, 200, 'other people can still sign in');
});

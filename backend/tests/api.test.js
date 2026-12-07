import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it, beforeAll, vi } from 'vitest';
import { app } from '../src/app.js';
import { Category, RefreshToken, User } from '../src/models/index.js';
const origin = 'http://localhost:5173',
  root = '/api/v1';
const password = 'ExpenseTest123';
const registerBody = (email) => ({ name: 'Asha Shah', email, password, confirmPassword: password });
function write(client, path, values = {}) {
  return client
    .post(root + path)
    .set('Origin', origin)
    .send(values);
}
const get = (client, path, token) =>
  client.get(root + path).set('Authorization', 'Bearer ' + token);
const modify = (client, method, path, token, body) =>
  client[method](root + path)
    .set('Authorization', 'Bearer ' + token)
    .send(body);
const register = (client, email) => write(client, '/auth/register', registerBody(email));

it('reports database readiness and applies the allowed origin', async () => {
  const client = request(app);
  const ready = await client.get('/health').set('Origin', origin).expect(200);
  expect(ready.body.data).toEqual({ status: 'ok' });
  expect(ready.headers['access-control-allow-origin']).toBe(origin);
  expect(ready.headers['access-control-allow-credentials']).toBe('true');
  await client.get('/health').set('Origin', 'https://unlisted.example.test').expect(403);
  const ping = vi
    .spyOn(mongoose.connection.db, 'command')
    .mockRejectedValueOnce(new Error('Offline'));
  try {
    const unavailable = await client.get('/health').expect(503);
    expect(unavailable.body).toMatchObject({ success: false, message: 'Database unavailable.' });
  } finally {
    ping.mockRestore();
  }
});
describe('authentication', () => {
  it('rolls back registration when creating its initial session fails', async () => {
    const email = 'rollback@example.test';
    const createSession = vi
      .spyOn(RefreshToken, 'create')
      .mockRejectedValueOnce(new Error('Unavailable'));
    try {
      await register(request(app), email).expect(500);
      expect(await User.exists({ email })).toBeNull();
    } finally {
      createSession.mockRestore();
    }
    await register(request(app), email).expect(201);
  });
  it('registers, hashes secrets, restores and rotates a token once', async () => {
    const agent = request.agent(app);
    const result = await register(agent, 'rotation@example.test').expect(201);
    expect(result.body.data.user).not.toHaveProperty('passwordHash');
    expect(result.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(result.headers['set-cookie'][0]).toContain('SameSite=Strict');
    const user = await User.findById(result.body.data.user._id).select('+passwordHash');
    expect(user.passwordHash).not.toBe(password);
    const stored = await RefreshToken.findOne({ userId: user.id }).select('+tokenHash');
    const oldCookie = result.headers['set-cookie'][0].split(';')[0];
    expect(oldCookie).not.toContain(stored.tokenHash);
    await get(agent, '/auth/me', result.body.data.accessToken).expect(200);
    const renewed = await write(agent, '/auth/refresh').expect(200);
    expect(renewed.headers['set-cookie'][0].split(';')[0]).not.toBe(oldCookie);
    await write(request(app), '/auth/refresh').set('Cookie', oldCookie).expect(401);
    await write(agent, '/auth/logout').expect(200);
    await get(agent, '/auth/me', renewed.body.data.accessToken).expect(401);
    await write(agent, '/auth/refresh').expect(401);
  });
  it('rejects invalid, duplicate, wrong-origin and uncredentialed requests', async () => {
    await write(request(app), '/auth/register', { email: 'no', password: 'short' }).expect(400);
    await register(request(app), 'dupe@example.test').expect(201);
    await register(request(app), 'DUPE@example.test').expect(409);
    await request(app)
      .post(root + '/auth/refresh')
      .set('Origin', 'http://example.test')
      .expect(403);
    await request(app)
      .post(root + '/auth/logout')
      .expect(403);
    await request(app)
      .get(root + '/transactions')
      .expect(401);
  });
  it('signs in, rejects expired JWTs and revokes all sessions on password update', async () => {
    await register(request(app), 'password@example.test').expect(201);
    await write(request(app), '/auth/login', {
      email: 'password@example.test',
      password: 'wrong',
    }).expect(401);
    const first = request.agent(app);
    const second = request.agent(app);
    const { body } = await write(first, '/auth/login', {
      email: 'password@example.test',
      password,
    }).expect(200);
    await write(second, '/auth/login', { email: 'password@example.test', password }).expect(200);
    const token = body.data.accessToken;
    const { sid, pv, sub } = jwt.decode(token);
    const expired = jwt.sign({ sid, pv }, process.env.JWT_SECRET, {
      subject: sub,
      issuer: 'spendwise',
      audience: 'spendwise-web',
      expiresIn: -1,
    });
    await get(first, '/auth/me', expired).expect(401);
    await modify(first, 'put', '/auth/change-password', token, {
      currentPassword: 'wrong',
      password: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }).expect(400);
    const changed = await modify(first, 'put', '/auth/change-password', token, {
      currentPassword: password,
      password: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }).expect(200);
    expect(changed.headers['set-cookie'][0]).toContain('spendwise_refresh=;');
    await write(second, '/auth/refresh').expect(401);
    await get(first, '/auth/me', token).expect(401);
    await write(first, '/auth/login', {
      email: 'password@example.test',
      password: 'NewPassword123',
    }).expect(200);
  });
  it('lists active sessions and revokes a selected session for its owner', async () => {
    const first = request.agent(app),
      second = request.agent(app),
      foreign = request.agent(app);
    const owner = (await register(first, 'sessions@example.test').expect(201)).body.data
      .accessToken;
    const other = (
      await write(second, '/auth/login', { email: 'sessions@example.test', password }).expect(200)
    ).body.data.accessToken;
    const unauthorized = (await register(foreign, 'session-outsider@example.test').expect(201)).body
      .data.accessToken;
    const {
      body: { data: sessions },
    } = await get(first, '/auth/sessions', owner).expect(200);
    expect(sessions).toHaveLength(2);
    const remote = sessions.find((session) => !session.current);
    expect(remote).not.toHaveProperty('tokenHash');
    await modify(foreign, 'delete', '/auth/sessions/' + remote._id, unauthorized).expect(404);
    await modify(
      first,
      'delete',
      '/auth/sessions/' + sessions.find((session) => session.current)._id,
      owner,
    ).expect(409);
    await modify(first, 'delete', '/auth/sessions/' + remote._id, owner).expect(200);
    await get(second, '/auth/me', other).expect(401);
    await write(second, '/auth/refresh').expect(401);
    await get(first, '/auth/me', owner).expect(200);
  });
});
describe('ledger and analytics', () => {
  const client = request(app);
  let token, other, food, salary, otherFood;
  const may = '2026-05';
  const tx = (values = {}) => ({
    title: 'Office groceries',
    amountPaise: 20000,
    type: 'expense',
    categoryId: food,
    transactionDate: '2026-05-01',
    paymentMethod: 'UPI',
    ...values,
  });
  const custom = { name: 'Books and supplies', type: 'expense', color: '#2563eb', icon: 'book' };
  beforeAll(async () => {
    token = (await register(client, 'ledger@example.test')).body.data.accessToken;
    other = (await register(client, 'other@example.test')).body.data.accessToken;
    const categories = (await get(client, '/categories', token)).body.data;
    expect(categories).toHaveLength(16);
    food = categories.find((item) => item.name === 'Food')._id;
    salary = categories.find((item) => item.name === 'Salary')._id;
    otherFood = (await get(client, '/categories', other)).body.data.find(
      (item) => item.name === 'Food',
    )._id;
  });
  it('validates IDs, ownership, kind, amounts and date', async () => {
    await modify(client, 'post', '/transactions', token, tx({ amountPaise: 0 })).expect(400);
    await modify(client, 'post', '/transactions', token, tx({ amountPaise: 10.1 })).expect(400);
    await modify(client, 'post', '/transactions', token, tx({ categoryId: salary })).expect(400);
    await modify(client, 'post', '/transactions', token, tx({ categoryId: otherFood })).expect(400);
    await modify(
      client,
      'post',
      '/transactions',
      token,
      tx({ transactionDate: '2026-02-30' }),
    ).expect(400);
    await get(client, '/transactions/invalid', token).expect(400);
  });
  it('creates one transaction for concurrent retries and retains ownership of the save key', async () => {
    const key = randomUUID();
    const save = (values = tx(), accessToken = token, idempotencyKey = key) =>
      modify(client, 'post', '/transactions', accessToken, values).set(
        'Idempotency-Key',
        idempotencyKey,
      );
    const before = (await Category.findById(food).select('+referenceCount')).referenceCount;
    await save(tx(), token, 'bad-key').expect(400);
    const [first, second] = await Promise.all([save(), save()]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
    const id = first.body.data._id;
    expect(second.body.data._id).toBe(id);
    expect((await Category.findById(food).select('+referenceCount')).referenceCount).toBe(
      before + 1,
    );
    await save(tx({ amountPaise: 300 })).expect(409);
    const separate = await save(tx({ categoryId: otherFood }), other).expect(201);
    expect(separate.body.data._id).not.toBe(id);
    await modify(client, 'delete', '/transactions/' + id, token).expect(200);
    await modify(client, 'delete', '/transactions/' + separate.body.data._id, other).expect(200);
    await save().expect(409);
    expect((await Category.findById(food).select('+referenceCount')).referenceCount).toBe(before);
  });
  it('creates, searches, paginates, edits, exports and deletes transactions with owner isolation', async () => {
    const first = (
      await modify(
        client,
        'post',
        '/transactions',
        token,
        tx({ amountPaise: 120, description: '   =SUM(1,2)' }),
      ).expect(201)
    ).body.data._id;
    const second = (
      await modify(
        client,
        'post',
        '/transactions',
        token,
        tx({ title: 'Office tea', amountPaise: 400 }),
      ).expect(201)
    ).body.data._id;
    const list = await get(
      client,
      '/transactions?search=office&type=expense&paymentMethod=UPI&from=2026-05-01&to=2026-05-01&limit=1&page=2&sort=amount-asc',
      token,
    ).expect(200);
    expect(list.body.data.map((item) => item._id)).toEqual([second]);
    expect(list.body.pagination).toMatchObject({ total: 2, totalPages: 2 });
    const csv = await get(client, '/transactions/export?search=groceries', token).expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain("'=SUM(1,2)");
    await get(client, '/transactions/' + first, other).expect(404);
    await modify(client, 'put', '/transactions/' + first, other, tx()).expect(404);
    await modify(client, 'delete', '/transactions/' + first, other).expect(404);
    const edited = await modify(
      client,
      'put',
      '/transactions/' + first,
      token,
      tx({ title: 'Updated title', amountPaise: 240 }),
    ).expect(200);
    expect(edited.body.data).toMatchObject({ title: 'Updated title', amountPaise: 240 });
    await get(client, '/transactions/' + first, token).expect(200);
    for (const id of [first, second])
      await modify(client, 'delete', '/transactions/' + id, token).expect(200);
  });
  it('manages custom categories and protects referenced categories', async () => {
    const id = (await modify(client, 'post', '/categories', token, custom).expect(201)).body.data
      ._id;
    await modify(client, 'post', '/categories', token, {
      ...custom,
      name: custom.name.toUpperCase(),
    }).expect(409);
    await get(client, '/categories/' + id, other).expect(404);
    await modify(client, 'put', '/categories/' + id, other, custom).expect(404);
    await modify(client, 'delete', '/categories/' + id, other).expect(404);
    await modify(client, 'put', '/categories/' + id, token, { ...custom, name: 'Books' }).expect(
      200,
    );
    const record = (
      await modify(client, 'post', '/transactions', token, tx({ categoryId: id })).expect(201)
    ).body.data._id;
    await modify(client, 'delete', '/categories/' + id, token).expect(409);
    await modify(client, 'delete', '/transactions/' + record, token).expect(200);
    await modify(client, 'delete', '/categories/' + id, token).expect(200);
    await get(client, '/categories/' + id, token).expect(404);
  });
  it('manages budgets and computes dashboard and reports from exact paise', async () => {
    const expense = (
      await modify(client, 'post', '/transactions', token, tx({ amountPaise: 20000 })).expect(201)
    ).body.data._id;
    await modify(
      client,
      'post',
      '/transactions',
      token,
      tx({ title: 'Salary', categoryId: salary, type: 'income', amountPaise: 100000 }),
    ).expect(201);
    await modify(
      client,
      'post',
      '/transactions',
      token,
      tx({ transactionDate: '2026-04-30', amountPaise: 1000 }),
    ).expect(201);
    await modify(
      client,
      'post',
      '/transactions',
      other,
      tx({ categoryId: otherFood, amountPaise: 990000 }),
    ).expect(201);
    const base = { year: 2026, month: 5, categoryId: null, limitPaise: 25000 };
    const overall = (await modify(client, 'post', '/budgets', token, base).expect(201)).body.data
      ._id;
    const scoped = (
      await modify(client, 'post', '/budgets', token, {
        ...base,
        categoryId: food,
        limitPaise: 10000,
      }).expect(201)
    ).body.data._id;
    await modify(client, 'post', '/budgets', token, base).expect(409);
    await modify(client, 'post', '/budgets', token, { ...base, categoryId: otherFood }).expect(400);
    await get(client, '/budgets/' + scoped, other).expect(404);
    await modify(client, 'put', '/budgets/' + scoped, other, base).expect(404);
    await modify(client, 'delete', '/budgets/' + scoped, other).expect(404);
    const budgets = (await get(client, '/budgets?month=' + may, token).expect(200)).body.data;
    expect(budgets.find((item) => item._id === overall)).toMatchObject({
      status: 'warning',
      progress: 80,
      remainingPaise: 5000,
    });
    expect(budgets.find((item) => item._id === scoped)).toMatchObject({
      status: 'exceeded',
      progress: 200,
      remainingPaise: -10000,
    });
    const summary = (await get(client, '/dashboard/summary?month=' + may, token).expect(200)).body
      .data;
    expect(summary).toMatchObject({
      balancePaise: 79000,
      incomePaise: 100000,
      expensePaise: 20000,
      savingsPaise: 80000,
      savingsPercent: 80,
    });
    const trends = (await get(client, '/dashboard/trends?month=' + may, token).expect(200)).body
      .data;
    expect(trends.daily[1].expensePaise).toBe(0);
    expect(trends.daily[0].expensePaise).toBe(20000);
    const params = '?from=2026-04-01&to=2026-06-30';
    const report = (await get(client, '/reports/monthly' + params, token).expect(200)).body.data;
    expect(report).toMatchObject({
      expensePaise: 21000,
      count: 3,
      averageDailyPaise: 231,
      highestCategory: { name: 'Food' },
    });
    expect(report.monthly[2]).toMatchObject({ key: '2026-06', count: 0 });
    for (const route of ['categories', 'income-expense', 'savings', 'export'])
      await get(client, '/reports/' + route + params, token).expect(200);
    await get(client, '/dashboard/recent-transactions?month=' + may, token).expect(200);
    await get(client, '/dashboard/categories?month=' + may, token).expect(200);
    await modify(client, 'put', '/budgets/' + overall, token, {
      ...base,
      limitPaise: 30000,
    }).expect(200);
    await modify(client, 'delete', '/budgets/' + scoped, token).expect(200);
    await modify(client, 'delete', '/transactions/' + expense, token).expect(200);
  });
  it('updates profile and persists preferences without accepting protected fields', async () => {
    await modify(client, 'put', '/users/profile', token, {
      name: 'Updated Name',
      email: 'spoof@example.test',
    }).expect(200);
    await modify(client, 'put', '/users/preferences', token, { theme: 'dark' }).expect(200);
    const { body } = await get(client, '/users/profile', token).expect(200);
    expect(body.data).toMatchObject({
      name: 'Updated Name',
      theme: 'dark',
      email: 'ledger@example.test',
    });
  });
});
import { randomUUID } from 'node:crypto';

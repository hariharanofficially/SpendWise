import { afterEach, expect, it, vi } from 'vitest';
import { api, replaceSession, sessionApi, sessionListener } from '../api/client';
import { getReports } from '../services/reports';

const grant = (id, accessToken) => ({ user: { _id: id }, accessToken });
const response = (config, data) => ({ config, status: 200, statusText: 'OK', headers: {}, data });
const unauthorized = (config) =>
  Object.assign(new Error('Expired'), { config, response: { status: 401 } });
const originalAdapter = api.defaults.adapter;
const originalSessionAdapter = sessionApi.defaults.adapter;

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  sessionApi.defaults.adapter = originalSessionAdapter;
  replaceSession(null);
});

it('rejects another account’s refresh grant without retrying the protected request', async () => {
  const onExpire = vi.fn();
  const unsubscribe = sessionListener(onExpire);
  try {
    replaceSession(grant('first', 'access-1'));
    const send = vi.fn(async (config) => {
      throw unauthorized(config);
    });
    api.defaults.adapter = send;
    sessionApi.defaults.adapter = async (config) =>
      response(config, { data: grant('second', 'access-2') });
    await expect(api.get('/example')).rejects.toHaveProperty('code', 'ERR_CANCELED');
    expect(send).toHaveBeenCalledTimes(1);
    expect(onExpire).toHaveBeenCalledTimes(1);
  } finally {
    unsubscribe();
  }
});

it('does not dispatch protected requests after the session is cleared', async () => {
  replaceSession(null);
  const send = vi.fn();
  api.defaults.adapter = send;
  await expect(api.get('/example')).rejects.toHaveProperty('code', 'ERR_CANCELED');
  expect(send).not.toHaveBeenCalled();
});

it('rejects a refresh grant without a usable access token', async () => {
  replaceSession(grant('first', 'access-1'));
  const onExpire = vi.fn();
  const unsubscribe = sessionListener(onExpire);
  try {
    api.defaults.adapter = async (config) => {
      throw unauthorized(config);
    };
    sessionApi.defaults.adapter = async (config) => response(config, { data: grant('first', '') });
    await expect(api.get('/example')).rejects.toHaveProperty('code', 'ERR_CANCELED');
    expect(onExpire).toHaveBeenCalledOnce();
  } finally {
    unsubscribe();
  }
});

it('reuses the monthly response for the report table, comparison and savings charts', async () => {
  replaceSession(grant('first', 'access-1'));
  const monthly = [
    { key: '2026-12', incomePaise: 50000, expensePaise: 20000, savingsPaise: 30000, count: 2 },
  ];
  const summary = { monthly, count: 2 };
  const categories = [{ name: 'Food', amountPaise: 20000 }];
  const requested = [];
  api.defaults.adapter = async (config) => {
    requested.push(config.url);
    return response(config, { data: config.url === '/reports/monthly' ? summary : categories });
  };
  const report = await getReports({ from: '2026-12-01', to: '2026-12-31' });
  expect(requested.sort()).toEqual(['/reports/categories', '/reports/monthly']);
  expect(report).toEqual({
    summary,
    comparison: monthly,
    categories,
    savings: [{ key: '2026-12', savingsPaise: 30000 }],
  });
});

it('refreshes and retries once when the account matches', async () => {
  replaceSession(grant('first', 'access-1'));
  sessionApi.defaults.adapter = async (config) =>
    response(config, { data: grant('first', 'access-2') });
  const tokens = [];
  api.defaults.adapter = async (config) => {
    tokens.push(config.headers.get('Authorization'));
    if (tokens.length === 1) throw unauthorized(config);
    return response(config, 'ok');
  };
  expect((await api.get('/example')).data).toBe('ok');
  expect(tokens).toEqual(['Bearer access-1', 'Bearer access-2']);
});

it.each([200, 401])('discards a late %s response after the account changes', async (status) => {
  replaceSession(grant('first', 'access-1'));
  const sent = Promise.withResolvers();
  const release = Promise.withResolvers();
  const send = vi.fn(async (config) => {
    sent.resolve();
    await release.promise;
    if (status === 401) throw unauthorized(config);
    return response(config, 'old response');
  });
  const refresh = vi.fn();
  api.defaults.adapter = send;
  sessionApi.defaults.adapter = refresh;
  const check = expect(api.get('/example')).rejects.toHaveProperty('code', 'ERR_CANCELED');
  await sent.promise;
  replaceSession(grant('second', 'access-2'));
  release.resolve();
  await check;
  expect(send).toHaveBeenCalledTimes(1);
  expect(refresh).not.toHaveBeenCalled();
});

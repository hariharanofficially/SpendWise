import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
const api = '/api/v1';
const headers = { Origin: 'http://localhost:5174' };
const password = 'LayoutExample123';

async function createLedger(page) {
  const response = await page.request.post(api + '/auth/register', {
    headers,
    data: {
      name: 'Asha Demo',
      email: 'layout-' + randomUUID() + '@example.test',
      password,
      confirmPassword: password,
    },
  });
  expect(response.status()).toBe(201);
  const {
    data: { accessToken },
  } = await response.json();
  const auth = { Authorization: 'Bearer ' + accessToken };
  const { data: categories } = await (
    await page.request.get(api + '/categories', { headers: auth })
  ).json();
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const month = day.slice(0, 7);
  const examples = [
    ['Monthly salary', 'income', 'Salary', 7650000, 'Bank transfer'],
    ['Freelance design', 'income', 'Freelance', 1250000, 'Bank transfer'],
    ['Apartment rent', 'expense', 'Rent', 1850000, 'Bank transfer'],
    ['Weekly groceries', 'expense', 'Food', 365000, 'UPI'],
    ['Metro recharge', 'expense', 'Transport', 160000, 'UPI'],
    ['Electricity bill', 'expense', 'Bills', 245000, 'UPI'],
    ['Health checkup', 'expense', 'Health', 235000, 'Debit card'],
    ['Weekend cinema', 'expense', 'Entertainment', 98000, 'Credit card'],
  ];
  for (const age of [2, 1, 0]) {
    const date = new Date(month + '-01T00:00:00Z');
    date.setUTCMonth(date.getUTCMonth() - age);
    for (const [index, [title, type, label, amount, method]] of examples.entries()) {
      date.setUTCDate(age ? 1 + index * 2 : 1 + (index % Number(day.slice(-2))));
      const categoryId = categories.find((item) => item.name === label && item.type === type)._id;
      const tx = await page.request.post(api + '/transactions', {
        headers: auth,
        data: {
          title,
          type,
          categoryId,
          amountPaise: amount - age * 1250,
          paymentMethod: method,
          transactionDate: date.toISOString().slice(0, 10),
        },
      });
      expect(tx.status()).toBe(201);
    }
  }
  const [year, number] = month.split('-').map(Number);
  for (const [categoryId, limitPaise] of [
    [null, 3700000],
    [categories.find((item) => item.name === 'Food')._id, 410000],
  ]) {
    const result = await page.request.post(api + '/budgets', {
      headers: auth,
      data: { year, month: number, categoryId, limitPaise },
    });
    expect(result.status()).toBe(201);
  }
}
async function capture(page, testInfo, file, fullPage = false) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath(file), fullPage, animations: 'disabled' });
}

test('renders populated desktop, tablet and mobile layouts without viewport overflow', async ({
  page,
}, testInfo) => {
  test.setTimeout(180000);
  const runtimeErrors = [];
  const failedResponses = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  page.on('response', (response) => {
    if (
      response.url().includes('/api/') &&
      response.status() >= 400 &&
      !(response.status() === 401 && response.url().endsWith('/auth/refresh'))
    )
      failedResponses.push(response.status() + ' ' + response.url());
  });
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Email address')).toBeFocused();
  await capture(page, testInfo, 'login-desktop.png');
  await createLedger(page);
  const screens = [
    ['/', 'Welcome, Asha'],
    ['/transactions', 'Transactions'],
    ['/transactions/new', 'Add transaction'],
    ['/categories', 'Categories'],
    ['/categories/new', 'Add category'],
    ['/budgets', 'Budgets'],
    ['/budgets/new', 'Add budget'],
    ['/reports', 'Monthly breakdown'],
    ['/profile', 'Profile'],
    ['/profile/password', 'Change password'],
    ['/settings', 'Sessions'],
  ];
  for (const width of [375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width <= 768 ? 900 : 1080 });
    for (const [url, heading] of screens) {
      await page.goto(url);
      await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible();
      if (url === '/budgets')
        await expect(page.getByRole('progressbar', { name: 'Overall budget' })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        url + ' at ' + width + ' px',
      ).toBe(true);
      if (url === '/' && [375, 768, 1440].includes(width)) {
        await expect(
          page.getByRole('img', { name: 'Bar chart comparing income and expenses by month' }),
        ).toBeVisible();
        await capture(page, testInfo, 'dashboard-' + width + '.png', width !== 375);
      }
      if (url === '/transactions' && [375, 1440].includes(width)) {
        await expect(page.getByRole('link', { name: /^Monthly salary/ }).first()).toBeVisible();
        await capture(page, testInfo, 'transactions-' + width + '.png');
      }
    }
  }
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
  await capture(page, testInfo, 'dashboard-dark-1440.png');
  expect(runtimeErrors).toEqual([]);
  expect(failedResponses).toEqual([]);
});

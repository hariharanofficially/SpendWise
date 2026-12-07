import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('applies the table filters to CSV and displays export validation errors', async ({ page }) => {
  const queries = [];
  let failExports = false;
  await page.addInitScript(() => {
    const schedule = window.setTimeout.bind(window);
    window.setTimeout = (callback, delay, ...args) =>
      schedule(callback, window.holdSearch && delay === 250 ? 30_000 : delay, ...args);
  });
  await page.route('**/api/v1/**', (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    const json = (data) => route.fulfill({ json: { data } });
    if (pathname.endsWith('/auth/refresh')) {
      return json({ user: { _id: 'sample', name: 'Asha', theme: 'light' }, accessToken: 'sample' });
    }
    const search = searchParams.get('search')?.toLowerCase() ?? '';
    const titles = ['Coffee', 'Rent'].filter((title) => title.toLowerCase().includes(search));
    if (pathname.endsWith('/export')) {
      if (failExports)
        return route.fulfill({ status: 400, json: { message: 'Sample export error' } });
      return route.fulfill({ contentType: 'text/csv', body: titles.join('\n') });
    }
    if (pathname.endsWith('/transactions')) {
      queries.push(searchParams.toString());
      const data = titles.map((title) => ({
        _id: title,
        title,
        type: 'expense',
        amountPaise: 10000,
        paymentMethod: 'UPI',
        transactionDate: '2026-12-10T05:30:00.000Z',
      }));
      return route.fulfill({
        json: { data, pagination: { page: 1, limit: 10, total: data.length, totalPages: 1 } },
      });
    }
    if (pathname.endsWith('/reports/monthly')) {
      return json({
        monthly: [],
        count: 0,
        averageDailyPaise: 0,
        incomePaise: 0,
        expensePaise: 0,
        savingsPaise: 0,
      });
    }
    return json([]);
  });

  await page.goto('/transactions');
  const search = page.getByRole('searchbox', { name: 'Search transactions' });
  const table = page.getByRole('table', { name: 'Transactions' });
  const button = page.getByRole('button', { name: 'Export CSV' });
  await search.fill('Coffee');
  await expect(table.getByText('Rent', { exact: true })).toHaveCount(0);
  await expect(table.getByText('Coffee', { exact: true })).toBeVisible();
  await page.evaluate(() => {
    window.holdSearch = true;
  });
  await search.fill('Rent');
  await expect(table.getByText('Coffee', { exact: true })).toBeVisible();
  const download = page.waitForEvent('download');
  await button.click();
  expect(await readFile(await (await download).path(), 'utf8')).toBe('Coffee');

  await page.getByLabel('From', { exact: true }).fill('2026-12-10');
  await expect.poll(() => queries.at(-1)).toContain('from=2026-12-10');
  await page.getByLabel('To', { exact: true }).fill('2026-12-01');
  await expect(page.getByText('End date must be on or after the start date.')).toBeVisible();
  await expect(button).toBeDisabled();
  await page.getByLabel('To', { exact: true }).fill('2026-12-10');
  await expect.poll(() => queries.at(-1)).toContain('to=2026-12-10');
  expect(queries.some((query) => query.includes('to=2026-12-01'))).toBe(false);
  await expect(button).toBeEnabled();

  failExports = true;
  for (const screen of ['transactions', 'reports']) {
    await page.goto('/' + screen);
    await button.click();
    await expect(page.getByText('Sample export error', { exact: true })).toBeVisible();
  }
});

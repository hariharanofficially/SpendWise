import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
const password = 'PlaywrightPass123';
const money = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
async function navigate(page, mobile, name) {
  if (mobile) await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: mobile ? 'Mobile navigation' : 'Main navigation' })
    .getByRole('link', { name, exact: true })
    .click();
}
async function add(page, { type, title, amount, category }) {
  await page.getByRole('link', { name: 'Add transaction', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Add transaction' })).toBeVisible();
  await page.getByText(type, { exact: true }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Amount (₹)').fill(amount);
  await page.getByLabel('Category', { exact: true }).selectOption({ label: category });
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible();
}
async function checkWidth(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}
test('registers, signs in, manages the ledger, exports CSV and restores a session', async ({
  page,
  isMobile,
}, testInfo) => {
  const email = 'browser-' + randomUUID() + '@example.test';
  const runtimeErrors = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Asha Test');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
  await navigate(page, isMobile, 'Settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await add(page, { type: 'income', title: 'Monthly salary', amount: '75000', category: 'Salary' });
  await expect(page.locator('.app-toast').filter({ hasText: 'Transaction added.' })).toHaveCSS(
    'pointer-events',
    'none',
  );
  await add(page, { type: 'expense', title: 'Apartment rent', amount: '18000', category: 'Rent' });
  await navigate(page, isMobile, 'Dashboard');
  await expect(page.getByText(money(57000), { exact: true }).first()).toBeVisible();
  await checkWidth(page);
  await navigate(page, isMobile, 'Transactions');
  await page.getByRole('link', { name: 'Edit Apartment rent' }).click();
  await page.getByLabel('Amount (₹)').fill('20000');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible();
  await navigate(page, isMobile, 'Dashboard');
  await expect(page.getByText(money(55000), { exact: true }).first()).toBeVisible();
  await navigate(page, isMobile, 'Categories');
  await page.getByRole('link', { name: 'Add category' }).click();
  await page.getByLabel('Category name').fill('Household');
  await page.getByRole('button', { name: 'Save category' }).click();
  await expect(page.getByRole('heading', { name: 'Household' })).toBeVisible();
  await navigate(page, isMobile, 'Budgets');
  await page.getByRole('link', { name: 'Add budget' }).first().click();
  await page.getByLabel('Spending limit (₹)').fill('25000');
  await page.getByRole('button', { name: 'Save budget' }).click();
  await expect(page.getByText('Near limit')).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Overall budget' })).toHaveAttribute(
    'aria-valuenow',
    '80',
  );
  await navigate(page, isMobile, 'Transactions');
  await page.getByRole('searchbox', { name: 'Search transactions' }).fill('Apartment');
  await page.getByLabel('Type', { exact: true }).selectOption('expense');
  await expect(page.getByRole('link', { name: /^Apartment rent/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Monthly salary/ })).toHaveCount(0);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const download = await downloadPromise;
  const csv = await readFile(await download.path(), 'utf8');
  expect(csv).toContain('Apartment rent');
  expect(csv).not.toContain('Monthly salary');
  await checkWidth(page);
  await page.getByRole('button', { name: 'Delete Apartment rent' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('No matching transactions')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Monthly salary/ })).toBeVisible();
  await navigate(page, isMobile, 'Reports');
  await expect(page.getByRole('heading', { name: 'Monthly breakdown' })).toBeVisible();
  await checkWidth(page);
  await navigate(page, isMobile, 'Settings');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await navigate(page, isMobile, 'Dashboard');
  await expect(page.getByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('dashboard-dark.png'),
    fullPage: true,
    animations: 'disabled',
  });
  await navigate(page, isMobile, 'Settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.goto('/transactions');
  await expect(page).toHaveURL(/\/login$/);
  expect(runtimeErrors).toEqual([]);
});

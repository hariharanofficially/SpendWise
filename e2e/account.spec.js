import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('signing into another account expires a tab that was open under the previous account', async ({
  page,
  context,
}) => {
  async function register(tab, name) {
    await tab.goto('/register');
    await tab.getByLabel('Full name').fill(name);
    await tab.getByLabel('Email address').fill(randomUUID() + '@example.test');
    await tab.getByLabel('Password', { exact: true }).fill('AccountExample123');
    await tab.getByLabel('Confirm password', { exact: true }).fill('AccountExample123');
    await tab.getByRole('button', { name: 'Create account' }).click();
    await expect(tab.getByRole('heading', { name: 'Welcome, ' + name })).toBeVisible();
  }

  await register(page, 'Asha');
  const second = await context.newPage();
  // Simulate a tab that opened its registration page while it was signed out.
  await second.route('**/api/v1/auth/refresh', (route) => route.fulfill({ status: 401 }));
  await register(second, 'Ravi');
  await expect(page.getByRole('alert')).toHaveText('Your session expired. Sign in to continue.');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(second.getByRole('heading', { name: 'Welcome, Ravi' })).toBeVisible();
});

test('edits profile, revokes other sessions, changes password and shows session expiry', async ({
  page,
  playwright,
}) => {
  const email = 'account-' + randomUUID() + '@example.test';
  const password = 'AccountExample123';
  const changed = 'UpdatedExample456';
  const headers = { Origin: 'http://localhost:5174' };
  const remote = await playwright.request.newContext({
    baseURL: 'http://localhost:5174',
    extraHTTPHeaders: headers,
  });
  try {
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Asha Account');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
    await page.getByRole('navigation').getByRole('link', { name: 'Profile', exact: true }).click();
    await page.getByLabel('Full name').fill('Asha Updated');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByText('Profile updated.')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Full name')).toHaveValue('Asha Updated');
    const login = await remote.post('/api/v1/auth/login', { data: { email, password } });
    expect(login.status()).toBe(200);
    await page.getByRole('navigation').getByRole('link', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: 'End session' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'End session' }).click();
    await expect(page.getByText('Session ended.')).toBeVisible();
    expect((await remote.post('/api/v1/auth/refresh')).status()).toBe(401);
    await page.getByRole('link', { name: 'Change password' }).click();
    await page.getByLabel('Current password').fill(password);
    await page.getByLabel('New password', { exact: true }).fill(changed);
    await page.getByLabel('Confirm new password').fill(changed);
    await page.getByRole('button', { name: 'Update password' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(changed);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
    const second = await remote.post('/api/v1/auth/login', { data: { email, password: changed } });
    expect(second.status()).toBe(200);
    const authorization = { Authorization: 'Bearer ' + (await second.json()).data.accessToken };
    const sessions = await remote.get('/api/v1/auth/sessions', { headers: authorization });
    const browser = (await sessions.json()).data.find((item) => !item.current);
    expect(
      (
        await remote.delete('/api/v1/auth/sessions/' + browser._id, { headers: authorization })
      ).status(),
    ).toBe(200);
    await page
      .getByRole('navigation')
      .getByRole('link', { name: 'Transactions', exact: true })
      .click();
    await expect(page.getByRole('alert')).toHaveText('Your session expired. Sign in to continue.');
  } finally {
    await remote.dispose();
  }
});

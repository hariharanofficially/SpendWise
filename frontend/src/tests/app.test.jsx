import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { refreshSession } from '../api/client';
import { authService } from '../services/auth';
import { userService } from '../services/user';
import { getDashboard } from '../services/dashboard';
import { transactionService } from '../services/transactions';
import { categoryService } from '../services/categories';
vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal()),
  refreshSession: vi.fn(),
  replaceSession: vi.fn(),
}));
vi.mock('../services/auth', () => ({ authService: { signIn: vi.fn(), sessions: vi.fn() } }));
vi.mock('../services/user', () => ({ userService: { preferences: vi.fn() } }));
vi.mock('../services/dashboard', () => ({ getDashboard: vi.fn() }));
vi.mock('../services/transactions', () => ({
  transactionService: { list: vi.fn(), save: vi.fn() },
}));
vi.mock('../services/categories', () => ({ categoryService: { list: vi.fn() } }));
// Real chart rendering is covered by Playwright. Keep the route tests independent of Recharts startup.
vi.mock('../components/charts/Charts', () => ({
  ChartContainer: ({ children }) => children,
  CategoryDonut: () => null,
  ComparisonChart: () => null,
  TrendChart: () => null,
}));
const account = {
  _id: 'abc',
  name: 'Asha Shah',
  email: 'asha@example.test',
  theme: 'light',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
};
const category = { _id: 'category-a', name: 'Food', type: 'expense' };
const row = {
  _id: 'first',
  title: 'Coffee',
  type: 'expense',
  amountPaise: 15000,
  transactionDate: '2026-05-01T00:00:00.000Z',
  paymentMethod: 'UPI',
  categoryId: category,
};
function mount(path, authenticated = true) {
  if (authenticated) refreshSession.mockResolvedValue({ user: account });
  else refreshSession.mockRejectedValue({ response: { status: 401 } });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ThemeProvider>
          <AppRoutes />
        </ThemeProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  authService.sessions.mockResolvedValue([]);
  categoryService.list.mockResolvedValue([category]);
  transactionService.list.mockResolvedValue({
    data: [],
    pagination: { page: 1, totalPages: 0, total: 0 },
  });
  getDashboard.mockResolvedValue({
    summary: {
      balancePaise: 100000,
      incomePaise: 150000,
      expensePaise: 50000,
      savingsPaise: 100000,
      savingsPercent: 66.67,
      budgetPaise: null,
      remainingBudgetPaise: null,
      budgets: [],
    },
    trends: { daily: [], monthly: [] },
    categories: [],
    recent: [],
  });
});
it('redirects a guest from a protected route and displays the login form', async () => {
  mount('/transactions', false);
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect(screen.getByLabelText('Email address')).toBeVisible();
});
it('shows login validation and toggles password visibility', async () => {
  const user = userEvent.setup();
  mount('/login', false);
  await user.click(await screen.findByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Enter a valid email address.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password', { exact: true })).toHaveAttribute('type', 'text');
});
it('checks confirm password and submits valid registration', async () => {
  const user = userEvent.setup();
  authService.signIn.mockResolvedValue({ user: account });
  mount('/register', false);
  await user.type(await screen.findByLabelText('Full name'), account.name);
  await user.type(screen.getByLabelText('Email address'), account.email);
  await user.type(screen.getByLabelText('Password', { exact: true }), 'TestPassword123');
  const confirm = screen.getByLabelText('Confirm password');
  await user.type(confirm, 'Mismatch123');
  await user.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText('Passwords must match.')).toBeVisible();
  await user.clear(confirm);
  await user.type(confirm, 'TestPassword123');
  await user.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
  expect(authService.signIn).toHaveBeenCalledWith(
    'register',
    expect.objectContaining({ email: account.email }),
  );
});
it('shows a dashboard loading state and renders real service values and an empty section', async () => {
  mount('/');
  expect(screen.getByRole('status', { name: 'Loading' })).toBeVisible();
  expect(await screen.findByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
  expect(screen.getByText('₹1,500.00')).toBeVisible();
  expect(screen.getByText('No transactions this month')).toBeVisible();
});
it('reports an API error and retries the dashboard', async () => {
  getDashboard.mockRejectedValueOnce(new Error('Service unavailable'));
  const user = userEvent.setup();
  mount('/');
  expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable');
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: 'Welcome, Asha' })).toBeVisible();
});
it('validates the transaction form and resends integer paise with the same save key', async () => {
  const user = userEvent.setup();
  transactionService.save.mockRejectedValueOnce(new Error('Save timed out')).mockResolvedValue({});
  mount('/transactions/new');
  await user.click(await screen.findByRole('button', { name: 'Save transaction' }));
  expect(await screen.findByText('Enter a title.')).toBeVisible();
  await user.type(screen.getByLabelText('Title'), 'Coffee');
  await user.type(screen.getByLabelText('Amount (₹)'), '150.07');
  await user.selectOptions(screen.getByLabelText('Category', { exact: true }), category._id);
  await user.click(screen.getByRole('button', { name: 'Save transaction' }));
  await screen.findAllByText('Save timed out');
  const saveKey = transactionService.save.mock.calls[0][2];
  expect(saveKey).toEqual(expect.any(String));
  await user.click(screen.getByRole('button', { name: 'Save transaction' }));
  await waitFor(() =>
    expect(transactionService.save).toHaveBeenNthCalledWith(
      2,
      undefined,
      expect.objectContaining({ amountPaise: 15007, title: 'Coffee' }),
      saveKey,
    ),
  );
});
it('requests server-side search and filters and displays an empty result', async () => {
  transactionService.list.mockResolvedValueOnce({
    data: [row],
    pagination: { page: 1, totalPages: 1, total: 1 },
  });
  const user = userEvent.setup();
  mount('/transactions');
  const table = await screen.findByRole('table', { name: 'Transactions' });
  expect(within(table).getByText('Coffee')).toBeVisible();
  await user.type(screen.getByRole('searchbox'), 'rent');
  await user.selectOptions(screen.getByLabelText('Type', { exact: true }), 'expense');
  await waitFor(() =>
    expect(transactionService.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'rent', type: 'expense', page: 1 }),
      expect.any(AbortSignal),
    ),
  );
  expect(await screen.findByText('No matching transactions')).toBeVisible();
});
it('persists theme choice and switches the document theme', async () => {
  userService.preferences.mockResolvedValue({ ...account, theme: 'dark' });
  const user = userEvent.setup();
  mount('/settings');
  await user.click(await screen.findByRole('button', { name: 'Dark', exact: true }));
  expect(userService.preferences).toHaveBeenCalledWith({ theme: 'dark' });
  await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'dark'));
});

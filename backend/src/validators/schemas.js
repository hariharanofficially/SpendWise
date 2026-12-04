import { z } from 'zod';
import { localDay } from '../utils/dates.js';
export const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid resource ID.');
export const type = z.enum(['income', 'expense']);
export const method = z.enum([
  'Cash',
  'UPI',
  'Debit card',
  'Credit card',
  'Bank transfer',
  'Other',
]);
export const theme = z.enum(['system', 'light', 'dark']);
export const name = z.string().trim().min(2).max(80);
const email = z.email().trim().toLowerCase().max(254);
const password = z
  .string()
  .min(10)
  .max(72)
  .regex(/[a-z]/, 'Use a lowercase letter.')
  .regex(/[A-Z]/, 'Use an uppercase letter.')
  .regex(/\d/, 'Use a number.')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Use at most 72 UTF-8 bytes.');
export const register = z
  .object({ name, email, password, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match.',
  });
export const login = z.object({
  email,
  password: z
    .string()
    .min(1)
    .max(72)
    .refine((value) => Buffer.byteLength(value) <= 72),
});
export const changePassword = z
  .object({ currentPassword: login.shape.password, password, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match.',
  })
  .refine((value) => value.password !== value.currentPassword, {
    path: ['password'],
    message: 'Choose a different password.',
  });
export const date = z.iso
  .date()
  .refine(
    (value) => value >= '1900-01-01' && value <= '9998-12-31',
    'Date must be between 1900 and 9998.',
  );
export const month = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .refine((value) => value >= '1900-01' && value <= '9998-12', 'Invalid month.');
const amount = z.number().int().positive().max(100_000_000_000);
export const transaction = z.object({
  title: z.string().trim().min(1).max(100),
  amountPaise: amount,
  type,
  categoryId: id,
  transactionDate: date,
  paymentMethod: method,
  description: z.string().trim().max(500).default(''),
});
export const icons = [
  'tag',
  'utensils',
  'car',
  'shopping',
  'receipt',
  'home',
  'heart',
  'book',
  'film',
  'plane',
  'wallet',
  'briefcase',
  'chart',
  'gift',
];
export const category = z.object({
  name: z.string().trim().min(1).max(40),
  type,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: z.enum(icons),
});
export const budget = z.object({
  categoryId: id.nullable().default(null),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(1900).max(9998),
  limitPaise: amount,
});
export const selectedMonth = z
  .object({ month: month.optional() })
  .transform((value) => value.month ?? localDay().slice(0, 7));
function validRange(value) {
  return !value.from || !value.to || value.from <= value.to;
}
export const transactionQuery = z
  .object({
    search: z.string().trim().max(100).optional(),
    type: type.optional(),
    categoryId: id.optional(),
    paymentMethod: method.optional(),
    from: date.optional(),
    to: date.optional(),
    sort: z.enum(['date-desc', 'date-asc', 'amount-desc', 'amount-asc']).default('date-desc'),
    page: z.coerce.number().int().min(1).max(100_000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .refine(validRange, { path: ['to'], message: 'End date must follow start date.' });
export const reportRange = z
  .object({ from: date.optional(), to: date.optional() })
  .transform(({ from, to }) => {
    const today = localDay();
    return { from: from ?? (to ?? today).slice(0, 4) + '-01-01', to: to ?? today };
  })
  .refine(
    (value) =>
      validRange(value) && (new Date(value.to) - new Date(value.from)) / 86_400_000 <= 3660,
    { path: ['to'], message: 'Choose a valid date range of at most ten years.' },
  );

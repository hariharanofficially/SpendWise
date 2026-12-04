import { z } from 'zod';
import { paymentMethods, toPaise } from '../utils/format';
export const nameRule = z.string().trim().min(2, 'Enter at least 2 characters.').max(80);
const email = z.email('Enter a valid email address.').trim().max(254);
export const passwordRules = [
  ['At least 10 characters', (value) => value.length >= 10],
  ['Uppercase and lowercase letters', (value) => /[a-z]/.test(value) && /[A-Z]/.test(value)],
  ['At least one number', (value) => /\d/.test(value)],
];
const password = z
  .string()
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use at most 72 UTF-8 bytes.')
  .refine(
    (value) => passwordRules.every(([, rule]) => rule(value)),
    'Use 10 characters, upper and lowercase letters, and a number.',
  );
export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.').max(72),
});
const matches = (value) => value.password === value.confirmPassword;
const mismatch = { path: ['confirmPassword'], message: 'Passwords must match.' };
export const registerSchema = z
  .object({ name: nameRule, email, password, confirmPassword: z.string() })
  .refine(matches, mismatch);
export const changeSchema = z
  .object({ currentPassword: signInSchema.shape.password, password, confirmPassword: z.string() })
  .refine(matches, mismatch)
  .refine((value) => value.password !== value.currentPassword, {
    path: ['password'],
    message: 'Choose a different password.',
  });
const amount = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Enter rupees with up to 2 decimal places.')
  .refine(
    (value) => toPaise(value) > 0 && toPaise(value) <= 100_000_000_000,
    'Enter an amount between ₹0.01 and ₹1,00,00,00,000.',
  );
const type = z.enum(['income', 'expense']);
export const transactionSchema = z.object({
  type,
  title: z.string().trim().min(1, 'Enter a title.').max(100),
  amount,
  categoryId: z.string().min(1, 'Select a category.'),
  paymentMethod: z.enum(paymentMethods),
  transactionDate: z.iso
    .date('Choose a date.')
    .refine(
      (value) => value >= '1900-01-01' && value <= '9998-12-31',
      'Choose a date between 1900 and 9998.',
    ),
  description: z.string().trim().max(500),
});
export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(40),
  type,
  color: z.string().regex(/^#[a-f\d]{6}$/i),
  icon: z.string().min(1),
});
export const budgetSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Choose a month.')
    .refine(
      (value) => value >= '1900-01' && value <= '9998-12',
      'Choose a month between 1900 and 9998.',
    ),
  categoryId: z.string(),
  amount,
});

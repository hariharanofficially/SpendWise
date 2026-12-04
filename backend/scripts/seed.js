import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Budget, Category, Transaction, User, initializeModels } from '../src/models/index.js';
import { createDefaultCategories } from '../src/services/default-categories.js';
import { saveReferenced } from '../src/services/ledger.js';
import { ledgerDate, localDay, shiftMonth } from '../src/utils/dates.js';
import { register } from '../src/validators/schemas.js';

dotenv.config({ quiet: true });
if (process.env.NODE_ENV !== 'development')
  throw new Error('The demo seed requires NODE_ENV=development.');
const uri =
  process.env.MONGODB_URI ||
  (await readFile('../.local/mongo-uri', 'utf8').catch(() => {
    throw new Error('Start npm run dev before seeding the built-in local database.');
  }));
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1):\d+\/spendwise(?:\?|$)/.test(uri))
  throw new Error('Demo data is restricted to a local MongoDB database named spendwise.');
const email = process.env.DEMO_EMAIL || 'demo@spendwise.test';
if (!email.endsWith('.test')) throw new Error('Demo email must use the reserved .test domain.');
const generated = !process.env.DEMO_PASSWORD;
const password = process.env.DEMO_PASSWORD || 'Demo9!' + randomBytes(18).toString('base64url');
const account = register.parse({ name: 'Asha Demo', email, password, confirmPassword: password });
await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
try {
  await initializeModels();
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await mongoose.connection.transaction(async (session) => {
    if (await User.exists({ email: account.email }).session(session))
      throw new Error('Demo account already exists. Use another DEMO_EMAIL to create a new demo.');
    const [created] = await User.create(
      [{ name: account.name, email: account.email, passwordHash }],
      { session },
    );
    await createDefaultCategories(created.id, session);
    return created;
  });
  const categories = await Category.find({ userId: user.id });
  const byName = new Map(categories.map((category) => [category.name, category.id]));
  const templates = [
    ['Monthly salary', 7650000, 'income', 'Salary', 'Bank transfer', 1],
    ['Apartment rent', 1850000, 'expense', 'Rent', 'Bank transfer', 2],
    ['Weekly groceries', 365000, 'expense', 'Food', 'UPI', 4],
    ['Metro recharge', 160000, 'expense', 'Transport', 'UPI', 5],
    ['Electricity bill', 245000, 'expense', 'Bills', 'UPI', 7],
    ['Home internet', 109900, 'expense', 'Bills', 'Credit card', 8],
    ['Freelance design', 1250000, 'income', 'Freelance', 'Bank transfer', 10],
    ['Weekend cinema', 98000, 'expense', 'Entertainment', 'UPI', 13],
    ['New running shoes', 329900, 'expense', 'Shopping', 'Debit card', 15],
    ['Health checkup', 235000, 'expense', 'Health', 'Debit card', 18],
    ['Groceries and produce', 200000, 'expense', 'Food', 'UPI', 22],
  ];
  const today = localDay();
  for (let index = -2; index <= 0; index++) {
    const month = shiftMonth(today.slice(0, 7), index);
    const [year, number] = month.split('-').map(Number);
    for (const [title, paise, type, category, paymentMethod, day] of templates) {
      const date =
        month +
        '-' +
        String(index === 0 ? Math.min(day, Number(today.slice(8))) : day).padStart(2, '0');
      await saveReferenced(Transaction, user.id, {
        title,
        amountPaise: paise + (index === -1 ? 7900 : 0),
        type,
        categoryId: byName.get(category),
        transactionDate: ledgerDate(date),
        paymentMethod,
      });
    }
    await saveReferenced(Budget, user.id, {
      year,
      month: number,
      categoryId: null,
      limitPaise: 4400000,
    });
    await saveReferenced(Budget, user.id, {
      year,
      month: number,
      categoryId: byName.get('Food'),
      limitPaise: 650000,
    });
  }
  console.log('Development demo seeded for ' + account.email + '.');
  if (generated) {
    await mkdirDemoCredential(account.email, password);
    console.log('Generated demo credentials saved to the ignored .local/demo-login.json file.');
  }
} finally {
  await mongoose.disconnect();
}
async function mkdirDemoCredential(email, password) {
  const { mkdir, writeFile } = await import('node:fs/promises');
  await mkdir('../.local', { recursive: true });
  await writeFile('../.local/demo-login.json', JSON.stringify({ email, password }, null, 2), {
    mode: 0o600,
  });
}

import { createHash, randomBytes } from 'node:crypto';
import { link, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Budget, Transaction, User, initializeModels } from '../src/models/index.js';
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
const defaultEmail = 'demo@spendwise.test';
const email = (process.env.DEMO_EMAIL || defaultEmail).trim().toLowerCase();
if (!email.endsWith('.test')) throw new Error('Demo email must use the reserved .test domain.');
const generated = !process.env.DEMO_PASSWORD;
const credentialsPath =
  email === defaultEmail
    ? '../.local/demo-login.json'
    : '../.local/demo-login-' +
      createHash('sha256').update(email).digest('hex').slice(0, 16) +
      '.json';
await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
try {
  await initializeModels();
  const existing = await User.findOne({ email }).select('+passwordHash');
  const password = process.env.DEMO_PASSWORD || (await demoPassword(existing));
  const account = register.parse({ name: 'Asha Demo', email, password, confirmPassword: password });
  if (existing && !(await bcrypt.compare(password, existing.passwordHash))) {
    throw new Error(
      'The demo account already exists with a different password. Check the credentials or choose another DEMO_EMAIL.',
    );
  }
  if (!existing) {
    const passwordHash = await bcrypt.hash(password, 12);
    await mongoose.connection.transaction(async (session) => {
      const [user] = await User.create(
        [{ name: account.name, email: account.email, passwordHash }],
        { session },
      );
      const categories = await createDefaultCategories(user.id, session);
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
          await saveReferenced(
            Transaction,
            user.id,
            {
              title,
              amountPaise: paise + (index === -1 ? 7900 : 0),
              type,
              categoryId: byName.get(category),
              transactionDate: ledgerDate(date),
              paymentMethod,
            },
            undefined,
            session,
          );
        }
        await saveReferenced(
          Budget,
          user.id,
          {
            year,
            month: number,
            categoryId: null,
            limitPaise: 4400000,
          },
          undefined,
          session,
        );
        await saveReferenced(
          Budget,
          user.id,
          {
            year,
            month: number,
            categoryId: byName.get('Food'),
            limitPaise: 650000,
          },
          undefined,
          session,
        );
      }
    });
  }
  console.log(
    existing
      ? 'Development demo already exists for ' + account.email + '.'
      : 'Development demo seeded for ' + account.email + '.',
  );
  if (generated) {
    console.log('Generated demo credentials are in ' + credentialsPath + '.');
  }
} finally {
  await mongoose.disconnect();
}
async function readCredentials(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function demoPassword(existing) {
  const saved = await readCredentials(credentialsPath);
  if (saved?.email === email && saved.password) return saved.password;
  if (saved) throw new Error('The demo credential file does not match this account.');
  if (existing) {
    const legacy = await readCredentials('../.local/demo-login.json');
    if (legacy?.email === email && legacy.password) {
      await saveCredentials(legacy.password);
      return legacy.password;
    }
    throw new Error(
      'The demo account already exists. Supply its DEMO_PASSWORD or choose another DEMO_EMAIL.',
    );
  }
  return saveCredentials('Demo9!' + randomBytes(18).toString('base64url'));
}

async function saveCredentials(password) {
  await mkdir('../.local', { recursive: true });
  const temporary = credentialsPath + '.' + randomBytes(8).toString('hex') + '.tmp';
  await writeFile(temporary, JSON.stringify({ email, password }, null, 2), {
    flag: 'wx',
    mode: 0o600,
  });
  try {
    await link(temporary, credentialsPath);
    return password;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const saved = await readCredentials(credentialsPath);
    if (saved?.email === email && saved.password) return saved.password;
    throw new Error('The demo credential file does not match this account.');
  } finally {
    await unlink(temporary);
  }
}

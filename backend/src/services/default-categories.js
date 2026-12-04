import { Category } from '../models/index.js';
const expenses = [
  ['Food', 'utensils'],
  ['Transport', 'car'],
  ['Shopping', 'shopping'],
  ['Bills', 'receipt'],
  ['Rent', 'home'],
  ['Health', 'heart'],
  ['Education', 'book'],
  ['Entertainment', 'film'],
  ['Travel', 'plane'],
  ['Other', 'tag'],
];
const income = [
  ['Salary', 'wallet'],
  ['Freelance', 'briefcase'],
  ['Business', 'briefcase'],
  ['Investment', 'chart'],
  ['Gift', 'gift'],
  ['Other', 'tag'],
];
const colors = [
  '#2563eb',
  '#0284c7',
  '#7c3aed',
  '#db2777',
  '#d97706',
  '#dc2626',
  '#16a34a',
  '#0d9488',
  '#475569',
  '#9333ea',
];
export function createDefaultCategories(userId, session) {
  const entries = [
    ...expenses.map((entry) => ['expense', ...entry]),
    ...income.map((entry) => ['income', ...entry]),
  ];
  return Category.insertMany(
    entries.map(([type, name, icon], index) => ({
      userId,
      type,
      name,
      icon,
      nameKey: name.toLowerCase(),
      color: colors[index % colors.length],
      isDefault: true,
    })),
    { session },
  );
}

import mongoose from 'mongoose';
import { Budget, Category, Transaction } from '../models/index.js';
import { HttpError, required } from '../utils/http.js';
import { dateMatch, monthRange } from '../utils/dates.js';

export function transactionFilter(userId, filter) {
  const { type, categoryId, paymentMethod, from, to, search } = filter;
  const match = {
    userId,
    ...(type && { type }),
    ...(categoryId && { categoryId }),
    ...(paymentMethod && { paymentMethod }),
  };
  if (from || to) match.transactionDate = dateMatch(filter);
  if (search) {
    const literal = search.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&');
    match.$or = [
      { title: { $regex: literal, $options: 'i' } },
      { description: { $regex: literal, $options: 'i' } },
    ];
  }
  return match;
}
const order = {
  'date-desc': ['transactionDate', -1],
  'date-asc': ['transactionDate', 1],
  'amount-desc': ['amountPaise', -1],
  'amount-asc': ['amountPaise', 1],
};
export const listTransactions = (match, sort = 'date-desc') => {
  const [key, direction] = order[sort];
  return Transaction.find(match)
    .sort({ [key]: direction, _id: direction })
    .populate('categoryId', 'name color icon type')
    .lean();
};

// Keep category references and their owning records in the same database transaction.
export async function saveReferenced(Model, userId, values, id) {
  return mongoose.connection.transaction(async (session) => {
    const existing = id
      ? required(await Model.findOne({ _id: id, userId }).session(session))
      : null;
    if (
      values.categoryId &&
      !(await Category.exists({
        _id: values.categoryId,
        userId,
        type: values.type ?? 'expense',
      }).session(session))
    ) {
      throw new HttpError(400, 'Choose a category that matches the selected type.', [
        { field: 'categoryId', message: 'Choose a matching category.' },
      ]);
    }
    if (String(existing?.categoryId ?? '') !== String(values.categoryId ?? '')) {
      if (values.categoryId)
        await Category.updateOne(
          { _id: values.categoryId, userId },
          { $inc: { referenceCount: 1 } },
          { session },
        );
      if (existing?.categoryId)
        await Category.updateOne(
          { _id: existing.categoryId, userId },
          { $inc: { referenceCount: -1 } },
          { session },
        );
    }
    if (existing) return existing.set(values).save({ session });
    const [created] = await Model.create([{ ...values, userId }], { session });
    return created;
  });
}
export async function removeReferenced(Model, userId, id) {
  return mongoose.connection.transaction(async (session) => {
    const record = required(await Model.findOneAndDelete({ _id: id, userId }, { session }));
    if (record.categoryId)
      await Category.updateOne(
        { _id: record.categoryId, userId },
        { $inc: { referenceCount: -1 } },
        { session },
      );
  });
}

export const safeTotal = (value) => {
  const number = Number(String(value ?? 0));
  if (!Number.isSafeInteger(number))
    throw new HttpError(422, 'This total exceeds the supported amount range.');
  return number;
};
export async function summarize(userId, query, group = 'type', expenseOnly = false) {
  const groupKey = {
    type: '$type',
    day: {
      $dateToString: { date: '$transactionDate', format: '%Y-%m-%d', timezone: 'Asia/Kolkata' },
    },
    month: {
      $dateToString: { date: '$transactionDate', format: '%Y-%m', timezone: 'Asia/Kolkata' },
    },
    category: '$categoryId',
  }[group];
  return Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        ...(query && { transactionDate: dateMatch(query) }),
        ...(expenseOnly && { type: 'expense' }),
      },
    },
    {
      $group: {
        _id: { key: groupKey, type: '$type' },
        total: { $sum: { $toDecimal: '$amountPaise' } },
        count: { $sum: 1 },
      },
    },
  ]).then((rows) =>
    rows.map((row) => ({
      key: String(row._id.key),
      type: row._id.type,
      amountPaise: safeTotal(row.total),
      count: row.count,
    })),
  );
}
export async function budgetsFor(userId, month) {
  const [year, number] = month.split('-').map(Number);
  const [budgets, expenses] = await Promise.all([
    Budget.find({ userId, year, month: number })
      .sort({ categoryId: 1 })
      .populate('categoryId', 'name color icon')
      .lean(),
    summarize(userId, monthRange(month), 'category', true),
  ]);
  const total = safeTotal(expenses.reduce((sum, row) => sum + BigInt(row.amountPaise), 0n));
  const byCategory = new Map(expenses.map((row) => [row.key, row.amountPaise]));
  return budgets.map((budget) => {
    const spentPaise = budget.categoryId
      ? (byCategory.get(String(budget.categoryId._id)) ?? 0)
      : total;
    return {
      ...budget,
      spentPaise,
      remainingPaise: budget.limitPaise - spentPaise,
      progress: (spentPaise / budget.limitPaise) * 100,
      status:
        spentPaise > budget.limitPaise
          ? 'exceeded'
          : spentPaise / budget.limitPaise >= 0.8
            ? 'warning'
            : 'on-track',
    };
  });
}

import { once } from 'node:events';
import { Router } from 'express';
import { z } from 'zod';
import { Budget, Category, Transaction } from '../models/index.js';
import {
  budget,
  category,
  id,
  selectedMonth,
  transaction,
  transactionQuery,
  type,
} from '../validators/schemas.js';
import {
  budgetsFor,
  createTransaction,
  listTransactions,
  removeReferenced,
  saveReferenced,
  transactionFilter,
} from '../services/ledger.js';
import { HttpError, parse, required, send } from '../utils/http.js';
import { csvHeaders, csvRow, rupees } from '../utils/csv.js';
import { ledgerDate, localDay } from '../utils/dates.js';

export const transactions = Router();
export const categories = Router();
export const budgets = Router();
const owned = (req) => ({ _id: parse(id, req.params.id), userId: req.user.id });
const transactionValues = (body) => {
  const values = parse(transaction, body);
  return { ...values, transactionDate: ledgerDate(values.transactionDate) };
};
transactions.get('/export', async (req, res) => {
  const filter = parse(transactionQuery, req.query);
  const cursor = listTransactions(transactionFilter(req.user.id, filter), filter.sort).cursor();
  const abort = new AbortController();
  res.once('close', () => abort.abort());
  try {
    csvHeaders(res, 'spendwise-transactions');
    res.write(
      '\uFEFF' +
        csvRow([
          'Date',
          'Title',
          'Type',
          'Category',
          'Amount (INR)',
          'Payment method',
          'Description',
        ]),
    );
    for await (const row of cursor) {
      if (abort.signal.aborted) break;
      const line = csvRow([
        localDay(row.transactionDate),
        row.title,
        row.type,
        row.categoryId?.name,
        rupees(row.amountPaise),
        row.paymentMethod,
        row.description,
      ]);
      if (!res.write(line)) await once(res, 'drain', { signal: abort.signal });
    }
    if (!abort.signal.aborted) res.end();
  } catch (error) {
    if (!abort.signal.aborted) throw error;
  } finally {
    await cursor.close();
  }
});
transactions.get('/', async (req, res) => {
  const filter = parse(transactionQuery, req.query);
  const match = transactionFilter(req.user.id, filter);
  const { page, limit, sort } = filter;
  const total = await Transaction.countDocuments(match);
  const totalPages = Math.ceil(total / limit);
  const actualPage = Math.min(page, Math.max(1, totalPages));
  const data = await listTransactions(match, sort)
    .skip((actualPage - 1) * limit)
    .limit(limit);
  res.json({ success: true, data, pagination: { page: actualPage, limit, total, totalPages } });
});
transactions.get('/:id', async (req, res) =>
  send(
    res,
    required(await Transaction.findOne(owned(req)).populate('categoryId', 'name color icon type')),
  ),
);
transactions.post('/', async (req, res) => {
  const idempotencyKey = req.get('Idempotency-Key');
  if (idempotencyKey !== undefined && !z.uuid().safeParse(idempotencyKey).success) {
    throw new HttpError(400, 'Idempotency-Key must be a UUID.');
  }
  const { row, created } = await createTransaction(
    req.user.id,
    transactionValues(req.body),
    idempotencyKey?.toLowerCase(),
  );
  send(
    res,
    row,
    created ? 201 : 200,
    created ? 'Transaction created' : 'Transaction already saved',
  );
});
transactions.put('/:id', async (req, res) =>
  send(
    res,
    await saveReferenced(Transaction, req.user.id, transactionValues(req.body), owned(req)._id),
  ),
);
transactions.delete('/:id', async (req, res) => {
  await removeReferenced(Transaction, req.user.id, owned(req)._id);
  send(res);
});

categories.get('/', async (req, res) => {
  const filter = parse(z.object({ type: type.optional() }), req.query);
  send(res, await Category.find({ userId: req.user.id, ...filter }).sort({ type: 1, name: 1 }));
});
categories.get('/:id', async (req, res) => send(res, required(await Category.findOne(owned(req)))));
categories.post('/', async (req, res) => {
  const values = parse(category, req.body);
  const row = await Category.create({
    ...values,
    userId: req.user.id,
    nameKey: values.name.toLowerCase(),
  });
  const publicRow = row.toObject();
  delete publicRow.nameKey;
  delete publicRow.referenceCount;
  send(res, publicRow, 201, 'Category created');
});
categories.put('/:id', async (req, res) => {
  const match = owned(req);
  const values = parse(category, req.body);
  const row = required(await Category.findOne(match));
  if (row.isDefault) throw new HttpError(409, 'Default categories are managed by SpendWise.');
  if (row.type !== values.type)
    throw new HttpError(409, 'A category keeps its original transaction type.');
  send(
    res,
    required(
      await Category.findOneAndUpdate(
        match,
        { ...values, nameKey: values.name.toLowerCase() },
        { returnDocument: 'after' },
      ),
    ),
  );
});
categories.delete('/:id', async (req, res) => {
  const match = owned(req);
  const deleted = await Category.findOneAndDelete({
    ...match,
    isDefault: false,
    referenceCount: 0,
  });
  if (!deleted) {
    required(await Category.exists(match));
    throw new HttpError(409, 'Only unused custom categories can be deleted.');
  }
  send(res);
});
budgets.get('/', async (req, res) =>
  send(res, await budgetsFor(req.user.id, parse(selectedMonth, req.query))),
);
budgets.get('/:id', async (req, res) => send(res, required(await Budget.findOne(owned(req)))));
budgets.post('/', async (req, res) =>
  send(
    res,
    await saveReferenced(Budget, req.user.id, parse(budget, req.body)),
    201,
    'Budget created',
  ),
);
budgets.put('/:id', async (req, res) =>
  send(res, await saveReferenced(Budget, req.user.id, parse(budget, req.body), owned(req)._id)),
);
budgets.delete('/:id', async (req, res) => {
  await removeReferenced(Budget, req.user.id, owned(req)._id);
  send(res);
});

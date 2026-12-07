import { once } from 'node:events';
import { z } from 'zod';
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
  findBudget,
  findTransaction,
  paginateTransactions,
  removeBudget,
  removeTransaction,
  saveBudget,
  transactionCursor,
  updateTransaction,
} from '../services/ledger.js';
import * as categories from '../services/categories.js';
import { HttpError, parse, send } from '../utils/http.js';
import { csvHeaders, csvRow, rupees } from '../utils/csv.js';
import { ledgerDate, localDay } from '../utils/dates.js';

const resourceId = (req) => parse(id, req.params.id);
const categoryFilter = z.object({ type: type.optional() });

const transactionValues = (body) => {
  const values = parse(transaction, body);
  return { ...values, transactionDate: ledgerDate(values.transactionDate) };
};

export const exportTransactions = async (req, res) => {
  const filter = parse(transactionQuery, req.query);
  const cursor = transactionCursor(req.user.id, filter);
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
};

export const listTransactionsPage = async (req, res) => {
  const page = await paginateTransactions(req.user.id, parse(transactionQuery, req.query));
  res.json({ success: true, ...page });
};

export const getTransaction = async (req, res) =>
  send(res, await findTransaction(req.user.id, resourceId(req)));

export const addTransaction = async (req, res) => {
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
};

export async function editTransaction(req, res) {
  const values = transactionValues(req.body);
  send(res, await updateTransaction(req.user.id, resourceId(req), values));
}

export const deleteTransaction = async (req, res) => {
  await removeTransaction(req.user.id, resourceId(req));
  send(res);
};

export const listCategories = async (req, res) =>
  send(res, await categories.listCategories(req.user.id, parse(categoryFilter, req.query)));

export const getCategory = async (req, res) =>
  send(res, await categories.getCategory(req.user.id, resourceId(req)));

export const addCategory = async (req, res) =>
  send(
    res,
    await categories.createCategory(req.user.id, parse(category, req.body)),
    201,
    'Category created',
  );

export const editCategory = async (req, res) =>
  send(
    res,
    await categories.updateCategory(req.user.id, resourceId(req), parse(category, req.body)),
  );

export const deleteCategory = async (req, res) => {
  await categories.removeCategory(req.user.id, resourceId(req));
  send(res);
};

export const listBudgets = async (req, res) =>
  send(res, await budgetsFor(req.user.id, parse(selectedMonth, req.query)));

export const getBudget = async (req, res) =>
  send(res, await findBudget(req.user.id, resourceId(req)));

export const addBudget = async (req, res) =>
  send(res, await saveBudget(req.user.id, parse(budget, req.body)), 201, 'Budget created');

export const editBudget = async (req, res) =>
  send(res, await saveBudget(req.user.id, parse(budget, req.body), resourceId(req)));

export const deleteBudget = async (req, res) => {
  await removeBudget(req.user.id, resourceId(req));
  send(res);
};

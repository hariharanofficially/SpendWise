import { Category } from '../models/index.js';
import { HttpError, required } from '../utils/http.js';

export function listCategories(userId, { type }) {
  return Category.find({ userId, ...(type && { type }) }).sort({ type: 1, name: 1 });
}

export async function getCategory(userId, id) {
  return required(await Category.findOne({ _id: id, userId }));
}

export async function createCategory(userId, values) {
  const row = await Category.create({ ...values, userId, nameKey: values.name.toLowerCase() });
  const publicRow = row.toObject();
  delete publicRow.nameKey;
  delete publicRow.referenceCount;
  return publicRow;
}

export async function updateCategory(userId, id, values) {
  const row = await getCategory(userId, id);
  if (row.isDefault) throw new HttpError(409, 'Default categories are managed by SpendWise.');
  if (row.type !== values.type) {
    throw new HttpError(409, 'A category keeps its original transaction type.');
  }
  return required(
    await Category.findOneAndUpdate(
      { _id: id, userId },
      { ...values, nameKey: values.name.toLowerCase() },
      { returnDocument: 'after' },
    ),
  );
}

export async function removeCategory(userId, id) {
  const match = { _id: id, userId };
  const deleted = await Category.findOneAndDelete({
    ...match,
    isDefault: false,
    referenceCount: 0,
  });
  if (!deleted) {
    required(await Category.exists(match));
    throw new HttpError(409, 'Only unused custom categories can be deleted.');
  }
}

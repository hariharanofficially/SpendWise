import mongoose from 'mongoose';
const { Schema } = mongoose;
const objectId = Schema.Types.ObjectId;
const timestamps = { timestamps: true };
const types = ['income', 'expense'];
const ref = (model) => ({ type: objectId, ref: model, required: true });
const money = {
  type: Number,
  required: true,
  min: 1,
  max: 100_000_000_000,
  validate: Number.isSafeInteger,
};
const userSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    passwordVersion: { type: Number, default: 0, select: false },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
    timezone: { type: String, default: 'Asia/Kolkata' },
  },
  timestamps,
);
const categorySchema = new Schema(
  {
    userId: ref('User'),
    name: { type: String, required: true, maxlength: 40 },
    nameKey: { type: String, required: true, select: false },
    type: { type: String, required: true, enum: types },
    color: { type: String, required: true, match: /^#[0-9a-f]{6}$/i },
    icon: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
    referenceCount: { type: Number, default: 0, select: false },
  },
  timestamps,
);
categorySchema.index({ userId: 1, type: 1, nameKey: 1 }, { unique: true });
const transactionSchema = new Schema(
  {
    userId: ref('User'),
    categoryId: ref('Category'),
    title: { type: String, required: true, maxlength: 100 },
    amountPaise: money,
    type: { type: String, required: true, enum: types },
    paymentMethod: {
      type: String,
      required: true,
      enum: ['Cash', 'UPI', 'Debit card', 'Credit card', 'Bank transfer', 'Other'],
    },
    transactionDate: { type: Date, required: true },
    description: { type: String, maxlength: 500, default: '' },
  },
  timestamps,
);
transactionSchema.index({ userId: 1, transactionDate: -1, _id: -1 });
transactionSchema.index({ userId: 1, amountPaise: -1, _id: -1 });
transactionSchema.index({ userId: 1, categoryId: 1, transactionDate: -1 });
const transactionCreationSchema = new Schema({
  userId: ref('User'),
  idempotencyKey: { type: String, required: true },
  requestHash: { type: String, required: true },
  transactionId: ref('Transaction'),
});
transactionCreationSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
const budgetSchema = new Schema(
  {
    userId: ref('User'),
    categoryId: { type: objectId, ref: 'Category', default: null },
    month: { type: Number, min: 1, max: 12, required: true, validate: Number.isInteger },
    year: { type: Number, min: 1900, max: 9999, required: true, validate: Number.isInteger },
    limitPaise: money,
  },
  timestamps,
);
budgetSchema.index({ userId: 1, year: 1, month: 1, categoryId: 1 }, { unique: true });
const tokenSchema = new Schema(
  {
    userId: ref('User'),
    tokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    passwordVersion: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
tokenSchema.index({ userId: 1, revokedAt: 1 });
export const User = mongoose.model('User', userSchema);
export const Category = mongoose.model('Category', categorySchema);
export const Transaction = mongoose.model('Transaction', transactionSchema);
export const TransactionCreation = mongoose.model('TransactionCreation', transactionCreationSchema);
export const Budget = mongoose.model('Budget', budgetSchema);
export const RefreshToken = mongoose.model('RefreshToken', tokenSchema);
export async function initializeModels() {
  await Promise.all(
    [User, Category, Transaction, TransactionCreation, Budget, RefreshToken].map((model) =>
      model.init(),
    ),
  );
}

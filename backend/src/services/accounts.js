import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../config/environment.js';
import { User, RefreshToken } from '../models/index.js';
import { HttpError } from '../utils/http.js';
import { createDefaultCategories } from './default-categories.js';
import { prepareSession } from './sessions.js';

const rounds = config.NODE_ENV === 'test' ? 4 : 12;
const dummyHash = await bcrypt.hash('SpendWise dummy credential 9', rounds);

export async function createAccount({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, rounds);
  return mongoose.connection.transaction(async (session) => {
    const [user] = await User.create([{ name, email, passwordHash }], { session });
    await createDefaultCategories(user.id, session);
    return { user, grant: await prepareSession(user, session) };
  });
}

export async function signInAccount({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash +passwordVersion');
  const valid = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !valid) throw new HttpError(401, 'Email or password is incorrect.');
  return { user, grant: await prepareSession(user) };
}

export async function changeAccountPassword(userId, { currentPassword, password }) {
  const user = await User.findById(userId).select('+passwordHash +passwordVersion');
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Current password is incorrect.');
  }
  const passwordHash = await bcrypt.hash(password, rounds);
  await mongoose.connection.transaction(async (session) => {
    const result = await User.updateOne(
      { _id: user.id, passwordVersion: user.passwordVersion },
      { $set: { passwordHash }, $inc: { passwordVersion: 1 } },
      { session },
    );
    if (!result.modifiedCount) {
      throw new HttpError(409, 'Password changed in another session. Sign in again.');
    }
    await RefreshToken.updateMany(
      { userId: user.id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { session },
    );
  });
}

export function updateAccount(userId, values) {
  return User.findByIdAndUpdate(userId, values, { returnDocument: 'after' });
}

import axios from 'axios';
const options = {
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  timeout: 12_000,
};
export const api = axios.create(options);
export const sessionApi = axios.create(options);
let accessToken = null;
let activeUserId = null;
let refreshRequest;
let generation = 0;
let onExpire = () => {};
const sessionEvent = 'spendwise:session-changed';

function expireSession() {
  replaceSession(null);
  onExpire();
}

export function sessionListener(callback) {
  onExpire = callback;
  const onStorage = (event) => {
    if (event.key === sessionEvent && (accessToken || refreshRequest)) expireSession();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    onExpire = () => {};
  };
}
export function replaceSession(data, { announce = false } = {}) {
  generation++;
  accessToken = data?.accessToken ?? null;
  activeUserId = data?.user?._id ?? null;
  if (announce) {
    try {
      localStorage.setItem(sessionEvent, crypto.randomUUID());
    } catch {
      // The refresh identity check also protects browsers that block storage.
    }
  }
}
// The refresh cookie is shared across tabs. Serialize requests that can replace it.
export function withSessionLock(action) {
  return globalThis.navigator?.locks?.request
    ? navigator.locks.request('spendwise-session-cookie', action)
    : action();
}
export function refreshSession() {
  const requestGeneration = generation;
  if (refreshRequest?.generation === requestGeneration) return refreshRequest.promise;

  const pending = { generation: requestGeneration };
  refreshRequest = pending;
  pending.promise = Promise.resolve()
    .then(() =>
      withSessionLock(async () => {
        if (requestGeneration !== generation) throw new axios.CanceledError('Session changed');
        const {
          data: { data: refreshed },
        } = await sessionApi.post('/auth/refresh');
        if (requestGeneration !== generation) throw new axios.CanceledError('Session changed');
        if (!refreshed?.user?._id || (activeUserId && refreshed.user._id !== activeUserId)) {
          expireSession();
          throw new axios.CanceledError('Session account changed');
        }
        activeUserId = refreshed.user._id;
        accessToken = refreshed.accessToken;
        return refreshed;
      }),
    )
    .finally(() => {
      if (refreshRequest === pending) refreshRequest = null;
    });
  return pending.promise;
}
api.interceptors.request.use(
  (request) => {
    request.sessionGeneration ??= generation;
    if (request.sessionGeneration !== generation || !accessToken) {
      throw new axios.CanceledError('Session changed');
    }
    request.headers.set('Authorization', 'Bearer ' + accessToken);
    return request;
  },
  (error) => {
    throw error;
  },
  { synchronous: true },
);
api.interceptors.response.use(
  (response) => {
    if (response.config.sessionGeneration !== generation)
      throw new axios.CanceledError('Session changed');
    return response;
  },
  async (error) => {
    const request = error.config;
    if (!request) throw error;
    const requestGeneration = request.sessionGeneration;
    if (requestGeneration !== generation) throw new axios.CanceledError('Session changed');
    if (error.response?.status !== 401 || request.retried || request.signal?.aborted) throw error;
    request.retried = true;
    try {
      // A preceding request may already have renewed the token.
      if (request.headers.get('Authorization') === 'Bearer ' + accessToken) await refreshSession();
    } catch (refreshError) {
      if (requestGeneration !== generation) throw new axios.CanceledError('Session changed');
      if (refreshError.response?.status === 401) expireSession();
      throw refreshError;
    }
    if (requestGeneration !== generation) throw new axios.CanceledError('Session changed');
    return api(request);
  },
);
export function errorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Try again.';
  if (axios.isAxiosError(error) && !error.response)
    return 'SpendWise could not reach the server. Check your connection and try again.';
  return error.message || 'Something went wrong. Try again.';
}
export async function csvErrorMessage(error) {
  const body = error.response?.data;
  if (body instanceof Blob && body.type.includes('json')) {
    const payload = await body
      .text()
      .then(JSON.parse)
      .catch(() => null);
    if (typeof payload?.message === 'string' && payload.message.trim()) return payload.message;
  }
  return errorMessage(error);
}

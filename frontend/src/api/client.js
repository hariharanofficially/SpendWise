import axios from 'axios';
const options = {
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  timeout: 12_000,
};
export const api = axios.create(options);
export const sessionApi = axios.create(options);
let accessToken = null;
let refreshRequest;
let generation = 0;
let onExpire = () => {};
export function sessionListener(callback) {
  onExpire = callback;
  return () => {
    onExpire = () => {};
  };
}
export function replaceSession(data) {
  generation++;
  accessToken = data?.accessToken ?? null;
}
// The refresh cookie is shared across tabs. Serialize requests that can replace it.
export function withSessionLock(action) {
  return globalThis.navigator?.locks?.request
    ? navigator.locks.request('spendwise-session-cookie', action)
    : action();
}
export function refreshSession() {
  if (!refreshRequest) {
    const requestGeneration = generation;
    refreshRequest = withSessionLock(() => sessionApi.post('/auth/refresh'))
      .then(({ data }) => {
        if (requestGeneration !== generation) throw new axios.CanceledError('Session changed');
        accessToken = data.data.accessToken;
        return data.data;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
}
api.interceptors.request.use((request) => {
  if (accessToken) request.headers.set('Authorization', 'Bearer ' + accessToken);
  return request;
});
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (error.response?.status !== 401 || !request || request.retried || request.signal?.aborted)
      throw error;
    request.retried = true;
    const currentGeneration = generation;
    try {
      // A preceding request may already have renewed the token.
      if (!accessToken || request.headers.get('Authorization') === 'Bearer ' + accessToken)
        await refreshSession();
    } catch (refreshError) {
      if (currentGeneration === generation && refreshError.response?.status === 401) {
        replaceSession(null);
        onExpire();
      }
      throw refreshError;
    }
    if (currentGeneration !== generation) throw new axios.CanceledError('Session changed');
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

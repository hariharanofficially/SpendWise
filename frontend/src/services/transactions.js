import { api } from '../api/client';
export const transactionService = {
  list: async (params, signal) => (await api.get('/transactions', { params, signal })).data,
  get: async (id, signal) => (await api.get('/transactions/' + id, { signal })).data.data,
  save: (id, values, idempotencyKey) =>
    id
      ? api.put('/transactions/' + id, values)
      : api.post('/transactions', values, { headers: { 'Idempotency-Key': idempotencyKey } }),
  remove: (id) => api.delete('/transactions/' + id),
  export: async (params) =>
    (await api.get('/transactions/export', { params, responseType: 'blob' })).data,
};

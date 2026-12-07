import { api } from '../api/client';
import { responseBody, responsePayload } from '../api/response';
export const transactionService = {
  list: (params, signal) => api.get('/transactions', { params, signal }).then(responseBody),
  get: (id, signal) => api.get('/transactions/' + id, { signal }).then(responsePayload),
  save: (id, values, idempotencyKey) =>
    id
      ? api.put('/transactions/' + id, values)
      : api.post('/transactions', values, { headers: { 'Idempotency-Key': idempotencyKey } }),
  remove: (id) => api.delete('/transactions/' + id),
  export: (params) =>
    api.get('/transactions/export', { params, responseType: 'blob' }).then(responseBody),
};

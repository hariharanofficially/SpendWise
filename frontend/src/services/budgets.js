import { api } from '../api/client';
import { responsePayload } from '../api/response';
export const budgetService = {
  list: (params, signal) => api.get('/budgets', { params, signal }).then(responsePayload),
  get: (id, signal) => api.get('/budgets/' + id, { signal }).then(responsePayload),
  save: (id, values) => (id ? api.put('/budgets/' + id, values) : api.post('/budgets', values)),
  remove: (id) => api.delete('/budgets/' + id),
};

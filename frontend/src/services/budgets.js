import { api } from '../api/client';
export const budgetService = {
  list: async (params, signal) => (await api.get('/budgets', { params, signal })).data.data,
  get: async (id, signal) => (await api.get('/budgets/' + id, { signal })).data.data,
  save: (id, values) => (id ? api.put('/budgets/' + id, values) : api.post('/budgets', values)),
  remove: (id) => api.delete('/budgets/' + id),
};

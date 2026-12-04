import { api } from '../api/client';
export const categoryService = {
  list: async (params, signal) => (await api.get('/categories', { params, signal })).data.data,
  get: async (id, signal) => (await api.get('/categories/' + id, { signal })).data.data,
  save: (id, values) =>
    id ? api.put('/categories/' + id, values) : api.post('/categories', values),
  remove: (id) => api.delete('/categories/' + id),
};

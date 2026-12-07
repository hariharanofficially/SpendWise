import { api } from '../api/client';
import { responsePayload } from '../api/response';
export const categoryService = {
  list: (params, signal) => api.get('/categories', { params, signal }).then(responsePayload),
  get: (id, signal) => api.get('/categories/' + id, { signal }).then(responsePayload),
  save: (id, values) =>
    id ? api.put('/categories/' + id, values) : api.post('/categories', values),
  remove: (id) => api.delete('/categories/' + id),
};

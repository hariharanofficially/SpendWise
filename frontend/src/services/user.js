import { api } from '../api/client';
import { responsePayload } from '../api/response';
export const userService = {
  get: (signal) => api.get('/users/profile', { signal }).then(responsePayload),
  update: (values) => api.put('/users/profile', values).then(responsePayload),
  preferences: (values) => api.put('/users/preferences', values).then(responsePayload),
};

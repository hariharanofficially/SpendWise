import { api } from '../api/client';
export const userService = {
  get: async (signal) => (await api.get('/users/profile', { signal })).data.data,
  update: async (values) => (await api.put('/users/profile', values)).data.data,
  preferences: async (values) => (await api.put('/users/preferences', values)).data.data,
};

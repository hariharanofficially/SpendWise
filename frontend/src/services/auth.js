import { api, sessionApi, withSessionLock } from '../api/client';
export const authService = {
  signIn: async (mode, values) =>
    withSessionLock(async () => (await sessionApi.post('/auth/' + mode, values)).data.data),
  logout: () => withSessionLock(() => sessionApi.post('/auth/logout')),
  changePassword: (values) => api.put('/auth/change-password', values),
  sessions: async (signal) => (await api.get('/auth/sessions', { signal })).data.data,
  revokeSession: (id) => api.delete('/auth/sessions/' + id),
};

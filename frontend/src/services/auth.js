import { api, sessionApi, withSessionLock } from '../api/client';
import { responsePayload } from '../api/response';
export const authService = {
  signIn: (mode, values) =>
    withSessionLock(() => sessionApi.post('/auth/' + mode, values).then(responsePayload)),
  logout: () => withSessionLock(() => sessionApi.post('/auth/logout')),
  changePassword: (values) => api.put('/auth/change-password', values),
  sessions: (signal) => api.get('/auth/sessions', { signal }).then(responsePayload),
  revokeSession: (id) => api.delete('/auth/sessions/' + id),
};

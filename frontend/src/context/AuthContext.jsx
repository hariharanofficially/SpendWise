import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isCancel } from 'axios';
import { refreshSession, replaceSession, sessionListener } from '../api/client';
import { authService } from '../services/auth';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, status: 'loading' });
  const restore = useCallback(async () => {
    setState({ user: null, status: 'loading' });
    try {
      const { user } = await refreshSession();
      setState({ user, status: 'ready' });
    } catch (error) {
      if (isCancel(error)) return;
      setState({ user: null, status: error.response?.status === 401 ? 'guest' : 'error', error });
    }
  }, []);
  useEffect(() => {
    const unsubscribe = sessionListener(() => setState({ user: null, status: 'expired' }));
    restore();
    return unsubscribe;
  }, [restore]);
  async function signIn(mode, values) {
    const data = await authService.signIn(mode, values);
    replaceSession(data, { announce: true });
    setState({ user: data.user, status: 'ready' });
  }
  function clearSession() {
    replaceSession(null, { announce: true });
    setState({ user: null, status: 'signed-out' });
  }
  async function logout() {
    await authService.logout();
    clearSession();
  }
  function updateUser(user) {
    setState((current) => ({ ...current, user }));
  }
  return (
    <AuthContext.Provider value={{ ...state, restore, signIn, logout, clearSession, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);

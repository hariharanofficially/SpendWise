import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { userService } from '../services/user';
const ThemeContext = createContext(null);
export function ThemeProvider({ children }) {
  const { user, updateUser } = useAuth();
  const theme = user?.theme || 'system';
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event) => setDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const resolved = theme === 'system' ? (dark ? 'dark' : 'light') : theme;
  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);
  async function setTheme(value) {
    updateUser(await userService.preferences({ theme: value }));
  }
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);

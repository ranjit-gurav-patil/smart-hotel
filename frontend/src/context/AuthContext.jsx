import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [hotel, setHotel] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('Mejwani_token'));
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const saved = localStorage.getItem('Mejwani_token');
    if (!saved) {
      setUser(null);
      setHotel(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setHotel(data.hotel);
      setToken(saved);
    } catch {
      localStorage.removeItem('Mejwani_token');
      setToken(null);
      setUser(null);
      setHotel(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async ({ email, password, hotelSlug = null }) => {
    const { data } = await api.post('/auth/login', { email, password, hotelSlug });
    localStorage.setItem('Mejwani_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setHotel(data.hotel);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('Mejwani_token');
    setToken(null);
    setUser(null);
    setHotel(null);
  };

  const refreshHotel = (updatedHotel) => setHotel(updatedHotel);

  return (
    <AuthContext.Provider value={{ user, hotel, token, loading, login, logout, refreshSession: loadSession, refreshHotel }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

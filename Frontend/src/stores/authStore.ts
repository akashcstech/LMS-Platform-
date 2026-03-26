import { create } from 'zustand';
import apiClient, { setAccessToken } from '@/lib/apiClient';

interface User {
  id: string;
  email: string;
  name?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  restoreAuth: () => void;
}

const TOKEN_KEY = 'lms_token';
const USER_KEY = 'lms_user';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.post('/auth/login', { email, password });
      console.log('[Auth] Login response:', data);

      const { token, user } = data;

      // Store in localStorage for persistence
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      console.log('[Auth] Token stored in localStorage');

      // Set token in API client
      setAccessToken(token);

      set({
        user,
        accessToken: token,
        isAuthenticated: true,
        isLoading: false,
      });
      console.log('[Auth] Auth state updated, redirect should follow');
    } catch (err: any) {
      console.error('[Auth] Login failed:', err.response?.data || err.message);
      set({ error: err.response?.data?.error || 'Login failed', isLoading: false });
      throw err;
    }
  },

  register: async (email, password, name) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.post('/auth/register', { email, password, name });
      console.log('[Auth] Register response:', data);

      const { token, user } = data;

      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));

      setAccessToken(token);

      set({
        user,
        accessToken: token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err: any) {
      console.error('[Auth] Register failed:', err.response?.data || err.message);
      set({ error: err.response?.data?.error || 'Registration failed', isLoading: false });
      throw err;
    }
  },

  logout: () => {
    console.log('[Auth] Logging out');
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setAccessToken(null);
    set({ user: null, accessToken: null, isAuthenticated: false });
  },

  clearError: () => set({ error: null }),

  restoreAuth: () => {
    const token = localStorage.getItem(TOKEN_KEY);
    const userStr = localStorage.getItem(USER_KEY);

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        setAccessToken(token);
        set({ user, accessToken: token, isAuthenticated: true });
        console.log('[Auth] Session restored from localStorage');
      } catch {
        // Corrupted data — clear it
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    }
  },
}));

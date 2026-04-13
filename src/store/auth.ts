import { create } from 'zustand';
import type { User, AuthResponse } from '../types';
import { UserRole } from '../constants';
import { api } from '../lib/api';
import { endpoints } from '../lib/endpoints';

interface AuthState {
  user: Pick<User, 'id' | 'email' | 'fullName' | 'role'> | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post<AuthResponse>(endpoints.auth.login, { email, password });
      const { accessToken, user } = response.data;

      // Only allow backoffice roles
      const allowed: string[] = [UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE];
      if (!allowed.includes(user.role)) {
        set({ isLoading: false, error: 'Backoffice access is restricted to staff accounts.' });
        return;
      }

      localStorage.setItem('auth_token', accessToken);
      localStorage.setItem('auth_user', JSON.stringify(user));

      set({
        user,
        token: accessToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      set({ isLoading: false, error: message });
    }
  },

  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null,
    });
  },

  hydrate: () => {
    const token = localStorage.getItem('auth_token');
    const userStr = localStorage.getItem('auth_user');

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as Pick<User, 'id' | 'email' | 'fullName' | 'role'>;
        set({ user, token, isAuthenticated: true });
      } catch {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      }
    }
  },
}));

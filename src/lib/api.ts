import axios from 'axios';
import type { ApiResponse, ApiListResponse } from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

/* ── Request interceptor: attach JWT ── */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ── Response interceptor: unwrap envelope & handle errors ── */
api.interceptors.response.use(
  (response) => {
    const data = response.data;

    // Handle envelope: if contract has { success, data }, return inner data
    if (data && typeof data === 'object' && 'success' in data) {
      if (data.success) {
        // For list endpoints, preserve meta alongside data
        if ('meta' in data) {
          return { ...response, data: { data: data.data, meta: data.meta } };
        }
        return { ...response, data: data.data };
      }

      // Server-side business error
      const error = new Error(data.message || 'An error occurred');
      (error as ApiBusinessError).code = data.error;
      (error as ApiBusinessError).serverMessage = data.message;
      return Promise.reject(error);
    }

    return response;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;

      // 401 → redirect to login
      if (status === 401) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }

      // Extract server message
      const message = data?.message || error.message || 'An unexpected error occurred';
      if (import.meta.env.DEV && (error.code === 'ECONNABORTED' || message.includes('timeout'))) {
        console.error(`[DEV] Request timeout for: ${error.config?.url}`);
      }
      
      const serverError = new Error(message);
      (serverError as ApiBusinessError).code = data?.error;
      (serverError as ApiBusinessError).serverMessage = message;
      (serverError as ApiBusinessError).statusCode = status;
      return Promise.reject(serverError);
    }
    
    if (import.meta.env.DEV && (error.code === 'ECONNABORTED' || error.message?.includes('timeout'))) {
      console.error(`[DEV] Request timeout for: ${error.config?.url}`);
    }

    return Promise.reject(error);
  },
);

interface ApiBusinessError extends Error {
  code?: string;
  serverMessage?: string;
  statusCode?: number;
}

export { api };
export type { ApiResponse, ApiListResponse, ApiBusinessError };

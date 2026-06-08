import type { ApiResponse, AuthTokens } from '@vrstream/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';
const AUTH_BASE = process.env.NEXT_PUBLIC_AUTH_URL ?? 'http://localhost:3001';

let accessToken: string | null = null;
let refreshToken: string | null = null;

// Restore tokens from localStorage on module load
if (typeof window !== 'undefined') {
  try {
    const stored = localStorage.getItem('vrstream-auth');
    if (stored) {
      const parsed = JSON.parse(stored);
      const t = parsed?.state?.tokens;
      if (t?.accessToken) {
        const payload = JSON.parse(atob(t.accessToken.split('.')[1]));
        if (payload.exp * 1000 > Date.now()) {
          accessToken = t.accessToken;
          refreshToken = t.refreshToken;
        }
      }
    }
  } catch {
    // ignore
  }
}
let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

export function setTokens(tokens: AuthTokens | null) {
  accessToken = tokens?.accessToken ?? null;
  refreshToken = tokens?.refreshToken ?? null;
}

async function doRefresh(): Promise<string | null> {
  if (!refreshToken) return null;
  try {
    const res = await fetch(`${AUTH_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      accessToken = null;
      refreshToken = null;
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('vrstream:logout'));
      return null;
    }
    const data = (await res.json()) as ApiResponse<{ tokens: AuthTokens }>;
    if (data.success && data.data) {
      accessToken = data.data.tokens.accessToken;
      refreshToken = data.data.tokens.refreshToken;
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('vrstream:tokens', { detail: data.data.tokens }));
      return accessToken;
    }
    return null;
  } catch { return null; }
}

type RequestOptions = RequestInit & { skipAuth?: boolean; isFormData?: boolean };

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { skipAuth = false, isFormData = false, ...rest } = options;
  const headers: Record<string, string> = {};
  if (!isFormData) headers['Content-Type'] = 'application/json';
  if (!skipAuth && accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
  headers['X-Request-ID'] = crypto.randomUUID();

  const isAuth = endpoint.startsWith('/auth');
  const url = endpoint.startsWith('http') ? endpoint : `${isAuth ? AUTH_BASE : API_BASE}${endpoint}`;

  let res = await fetch(url, { ...rest, headers: { ...headers, ...rest.headers } });

  if (res.status === 401 && !skipAuth && refreshToken) {
    if (!isRefreshing) {
      isRefreshing = true;
      const t = await doRefresh();
      isRefreshing = false;
      refreshQueue.forEach(cb => cb(t));
      refreshQueue = [];
      if (t) {
        headers['Authorization'] = `Bearer ${t}`;
        res = await fetch(url, { ...rest, headers: { ...headers, ...rest.headers } });
      }
    } else {
      const t = await new Promise<string | null>(r => refreshQueue.push(r));
      if (t) {
        headers['Authorization'] = `Bearer ${t}`;
        res = await fetch(url, { ...rest, headers: { ...headers, ...rest.headers } });
      }
    }
  }

  if (res.status === 204) return { success: true };
  const data = (await res.json()) as ApiResponse<T>;
  if (!res.ok && !data.error) return { success: false, error: { code: 'HTTP_ERROR', message: `Request failed with status ${res.status}` } };
  return data;
}

export const api = {
  get: <T>(url: string, opts?: RequestOptions) => apiRequest<T>(url, { method: 'GET', ...opts }),
  post: <T>(url: string, body?: unknown, opts?: RequestOptions) => apiRequest<T>(url, { method: 'POST', body: body ? JSON.stringify(body) : undefined, ...opts }),
  patch: <T>(url: string, body?: unknown, opts?: RequestOptions) => apiRequest<T>(url, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined, ...opts }),
  delete: <T>(url: string, opts?: RequestOptions) => apiRequest<T>(url, { method: 'DELETE', ...opts }),
};
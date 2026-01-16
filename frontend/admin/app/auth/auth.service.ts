export type AuthSession = {
  user: { id: string };
  company: { id: string; slug?: string };
  role: string;
  sessionId: string;
  accessTokenExpiresAt?: number;
};

export type LoginParams = {
  companySlug: string;
  email: string;
  password: string;
};

type ApiError = {
  message?: string;
  error?: string;
};

async function readApiError(res: Response): Promise<string> {
  const data = (await res.json().catch(() => null)) as ApiError | null;
  return data?.message ?? data?.error ?? `Request failed (${res.status})`;
}

async function requestJson<T>(
  input: RequestInfo | URL,
  init: RequestInit,
): Promise<T> {
  const res = await fetch(input, {
    ...init,
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    throw new Error(await readApiError(res));
  }

  return (await res.json()) as T;
}

export const authService = {
  async login(params: LoginParams): Promise<AuthSession> {
    return requestJson<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async logout(): Promise<void> {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });

    if (!res.ok) {
      throw new Error(await readApiError(res));
    }
  },

  async refreshToken(): Promise<AuthSession> {
    return requestJson<AuthSession>('/api/auth/refresh', { method: 'POST' });
  },

  async getCurrentUser(): Promise<AuthSession | null> {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
    });

    if (res.status === 401) return null;

    if (!res.ok) {
      throw new Error(await readApiError(res));
    }

    return (await res.json()) as AuthSession;
  },
};

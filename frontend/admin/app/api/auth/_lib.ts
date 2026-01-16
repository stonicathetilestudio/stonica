import type { NextResponse } from 'next/server';

export const ACCESS_COOKIE = 'stonica_access_token';
export const REFRESH_COOKIE = 'stonica_refresh_token';

export type JwtPayload = {
  sub: string;
  companyId: string;
  role: string;
  sessionId: string;
  type: string;
  exp?: number;
};

export type AuthSession = {
  user: { id: string };
  company: { id: string; slug?: string };
  role: string;
  sessionId: string;
  accessTokenExpiresAt?: number;
};

export function backendBaseUrl(): string {
  const raw = process.env.BACKEND_URL ?? 'http://localhost:3000';
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

function base64UrlToString(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function decodeJwtPayload(token: string): JwtPayload {
  const parts = token.split('.');
  if (parts.length < 2) {
    throw new Error('Invalid token');
  }

  const json = base64UrlToString(parts[1]);
  return JSON.parse(json) as JwtPayload;
}

export function sessionFromAccessToken(params: {
  accessToken: string;
  companySlug?: string;
}): AuthSession {
  const payload = decodeJwtPayload(params.accessToken);

  return {
    user: { id: payload.sub },
    company: { id: payload.companyId, slug: params.companySlug },
    role: payload.role,
    sessionId: payload.sessionId,
    accessTokenExpiresAt: payload.exp ? payload.exp * 1000 : undefined,
  };
}

export function tokenMaxAgeSeconds(token: string, fallbackSeconds: number): number {
  const payload = decodeJwtPayload(token);
  const nowSeconds = Math.floor(Date.now() / 1000);
  return payload.exp ? Math.max(0, payload.exp - nowSeconds) : fallbackSeconds;
}

export function setAuthCookiesOnResponse(
  res: NextResponse,
  tokens: { accessToken: string; refreshToken: string },
) {
  const secure = process.env.NODE_ENV === 'production';

  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: tokenMaxAgeSeconds(tokens.accessToken, 60 * 15),
  });

  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: tokenMaxAgeSeconds(tokens.refreshToken, 60 * 60 * 24 * 30),
  });
}

export function clearAuthCookiesOnResponse(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  res.cookies.set(REFRESH_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

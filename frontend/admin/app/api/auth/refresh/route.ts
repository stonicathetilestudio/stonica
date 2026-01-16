import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  backendBaseUrl,
  REFRESH_COOKIE,
  clearAuthCookiesOnResponse,
  setAuthCookiesOnResponse,
  sessionFromAccessToken,
} from '../_lib';

export async function POST() {
  const jar = await cookies();
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json({ message: 'Unauthenticated' }, { status: 401 });
  }

  const res = await fetch(`${backendBaseUrl()}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as
      | { message?: string; error?: string }
      | null;

    const response = NextResponse.json(
      { message: data?.message ?? data?.error ?? 'Unauthenticated' },
      { status: 401 },
    );
    clearAuthCookiesOnResponse(response);
    return response;
  }

  const tokens = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
  };

  const response = NextResponse.json(
    sessionFromAccessToken({ accessToken: tokens.accessToken }),
    { status: 200 },
  );
  setAuthCookiesOnResponse(response, tokens);
  return response;
}

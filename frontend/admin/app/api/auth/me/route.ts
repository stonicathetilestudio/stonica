import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  backendBaseUrl,
  clearAuthCookiesOnResponse,
  decodeJwtPayload,
  sessionFromAccessToken,
  setAuthCookiesOnResponse,
} from '../_lib';

export async function GET() {
  const jar = await cookies();
  const accessToken = jar.get(ACCESS_COOKIE)?.value;

  if (accessToken) {
    try {
      const payload = decodeJwtPayload(accessToken);
      const expMs = payload.exp ? payload.exp * 1000 : undefined;
      if (!expMs || expMs > Date.now() + 30_000) {
        return NextResponse.json(sessionFromAccessToken({ accessToken }), {
          status: 200,
        });
      }
    } catch {
      const response = NextResponse.json(
        { message: 'Unauthenticated' },
        { status: 401 },
      );
      clearAuthCookiesOnResponse(response);
      return response;
    }
  }

  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    const response = NextResponse.json(
      { message: 'Unauthenticated' },
      { status: 401 },
    );
    clearAuthCookiesOnResponse(response);
    return response;
  }

  const res = await fetch(`${backendBaseUrl()}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const response = NextResponse.json(
      { message: 'Unauthenticated' },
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

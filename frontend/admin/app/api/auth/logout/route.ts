import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE,
  backendBaseUrl,
  clearAuthCookiesOnResponse,
} from '../_lib';

export async function POST() {
  const jar = await cookies();
  const accessToken = jar.get(ACCESS_COOKIE)?.value;

  try {
    if (accessToken) {
      await fetch(`${backendBaseUrl()}/auth/logout`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${accessToken}`,
        },
        signal: AbortSignal.timeout(10_000),
      }).catch(() => null);
    }
  } finally {
    const response = NextResponse.json({ ok: true }, { status: 200 });
    clearAuthCookiesOnResponse(response);
    return response;
  }
}

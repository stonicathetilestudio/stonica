import { NextResponse } from 'next/server';
import {
  backendBaseUrl,
  setAuthCookiesOnResponse,
  sessionFromAccessToken,
} from '../_lib';

type LoginBody = {
  companySlug: string;
  email: string;
  password: string;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as LoginBody | null;

  if (!body?.companySlug || !body.email || !body.password) {
    return NextResponse.json({ message: 'Invalid request' }, { status: 400 });
  }

  const res = await fetch(`${backendBaseUrl()}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      companySlug: body.companySlug,
      email: body.email,
      password: body.password,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as
      | { message?: string; error?: string }
      | null;
    return NextResponse.json(
      { message: data?.message ?? data?.error ?? 'Login failed' },
      { status: res.status },
    );
  }

  const tokens = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
  };

  const response = NextResponse.json(
    sessionFromAccessToken({
      accessToken: tokens.accessToken,
      companySlug: body.companySlug,
    }),
    { status: 200 },
  );

  setAuthCookiesOnResponse(response, tokens);
  return response;
}

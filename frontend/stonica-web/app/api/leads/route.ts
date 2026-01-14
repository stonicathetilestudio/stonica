import { headers } from "next/headers";

type LeadPayload = {
  name: string;
  mobile: string;
  email: string;
  city: string;
  note?: string;
  roomType?: string;
  honeypot?: string;
};

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizePhone(value: string) {
  return value.replace(/[^0-9+]/g, "").trim();
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return Response.json({ ok: false, error: "invalid_content_type" }, { status: 415 });
  }

  let body: LeadPayload;
  try {
    body = (await request.json()) as LeadPayload;
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const city = (body.city ?? "").trim();
  const mobile = normalizePhone(body.mobile ?? "");

  if (body.honeypot && body.honeypot.trim().length > 0) {
    return Response.json({ ok: true }, { status: 200 });
  }

  if (name.length < 2 || name.length > 80) {
    return Response.json({ ok: false, error: "invalid_name" }, { status: 400 });
  }

  if (!isValidEmail(email)) {
    return Response.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  if (city.length < 2 || city.length > 80) {
    return Response.json({ ok: false, error: "invalid_city" }, { status: 400 });
  }

  if (mobile.length < 8 || mobile.length > 16) {
    return Response.json({ ok: false, error: "invalid_mobile" }, { status: 400 });
  }

  const h = await headers();
  const forwardedFor = h.get("x-forwarded-for") ?? "";
  const ip = forwardedFor.split(",")[0]?.trim() ?? "";
  const userAgent = h.get("user-agent") ?? "";

  const lead = {
    name,
    email,
    city,
    mobile,
    note: (body.note ?? "").trim().slice(0, 800),
    roomType: body.roomType ?? null,
    createdAt: new Date().toISOString(),
    ip,
    userAgent,
    source: "stonica-web",
  };

  const webhookUrl = process.env.LEADS_WEBHOOK_URL;

  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(lead),
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        return Response.json({ ok: false, error: "webhook_failed" }, { status: 502 });
      }

      return Response.json({ ok: true }, { status: 200 });
    } catch {
      return Response.json({ ok: false, error: "webhook_failed" }, { status: 502 });
    }
  }

  return Response.json(
    {
      ok: false,
      error: "missing_storage",
      message:
        "Set LEADS_WEBHOOK_URL to store leads (e.g. Zapier/Make/Apps Script).",
    },
    { status: 503 },
  );
}

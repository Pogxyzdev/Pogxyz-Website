import { NextResponse } from 'next/server';

// Ověření Cloudflare Turnstile tokenu (server-side, secret nikdy neopouští server).
export async function POST(req: Request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return NextResponse.json({ ok: true, skipped: true });

  const body = await req.json().catch(() => null);
  const token = body?.token;
  if (typeof token !== 'string' || token.length < 10 || token.length > 3000) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = await r.json();
    return NextResponse.json({ ok: !!data.success }, { status: data.success ? 200 : 403 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}

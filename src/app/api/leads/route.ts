import { NextResponse } from "next/server";

// Demo-grade in-memory limits, same caveat as the intake route.
const RATE_LIMIT_PER_HOUR = 3;
const DAILY_CAP = 50;

const hitsByIp = new Map<string, number[]>();
let dailyCount = 0;
let dailyDate = new Date().toDateString();

function checkLimits(ip: string): string | null {
  const today = new Date().toDateString();
  if (today !== dailyDate) {
    dailyDate = today;
    dailyCount = 0;
  }
  if (dailyCount >= DAILY_CAP) {
    return "Daily demo limit reached. Please try again tomorrow.";
  }
  const now = Date.now();
  const hits = (hitsByIp.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (hits.length >= RATE_LIMIT_PER_HOUR) {
    return "Too many submissions. Please wait an hour.";
  }
  hits.push(now);
  hitsByIp.set(ip, hits);
  dailyCount += 1;
  return null;
}

function money(n: unknown): string | null {
  return typeof n === "number" && Number.isFinite(n) && n >= 0
    ? `$${n.toFixed(2)}`
    : null;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

  const limitError = checkLimits(ip);
  if (limitError) {
    return NextResponse.json({ error: limitError }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email =
    typeof body === "object" && body !== null && "email" in body
      ? String((body as { email: unknown }).email ?? "").trim().toLowerCase()
      : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const summary =
    typeof body === "object" && body !== null && "summary" in body
      ? ((body as { summary: unknown }).summary as Record<string, unknown>)
      : {};
  const current = money(summary?.current);
  const optimised = money(summary?.optimised);
  const saving = money(summary?.saving);

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Lead capture is not configured yet." },
      { status: 502 },
    );
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };

  // 1) Store the lead in the Resend Audience.
  let stored = false;
  try {
    const contactRes = await fetch("https://api.resend.com/contacts", {
      method: "POST",
      headers,
      body: JSON.stringify({ email, unsubscribed: false }),
    });
    // 409 = contact already exists, which still means the lead is stored.
    stored = contactRes.ok || contactRes.status === 409;
    if (!stored) {
      console.error("Resend contact error", contactRes.status, await contactRes.text());
    }
  } catch (err) {
    console.error("Resend contact failed", err);
  }

  if (!stored) {
    return NextResponse.json(
      { error: "Couldn't save your email. Please try again." },
      { status: 502 },
    );
  }

  // 2) Send the transactional report email.
  const lines = [
    "Your TokenTrim savings report",
    "",
    current ? `Current estimated cost: ${current}/month` : null,
    optimised ? `Optimised estimated cost: ${optimised}/month` : null,
    saving ? `Estimated saving: ${saving}/month` : null,
    "",
    "See the full lever-by-lever breakdown: https://tokentrim-wine.vercel.app/",
    "",
    "Estimates from a December 2026 pricing snapshot. Your actual bill depends on your traffic.",
  ].filter(Boolean);

  let emailed = false;
  try {
    const emailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers,
      body: JSON.stringify({
        from: "TokenTrim <onboarding@resend.dev>",
        to: [email],
        subject: "Your TokenTrim savings report",
        text: lines.join("\n"),
      }),
    });
    emailed = emailRes.ok;
    if (!emailed) {
      console.error("Resend email error", emailRes.status, await emailRes.text());
    }
  } catch (err) {
    console.error("Resend email failed", err);
  }

  return NextResponse.json({
    stored: true,
    emailed,
    message: emailed
      ? "Report sent — check your inbox."
      : "Email saved. Delivery is limited in this demo (no verified sending domain yet).",
  });
}
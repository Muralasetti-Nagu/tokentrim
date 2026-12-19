import { NextResponse } from "next/server";
import { parseWorkload } from "@/lib/intake";
import { PROVIDERS } from "@/lib/pricing";

// Demo-grade in-memory limits: counters reset when the serverless
// function restarts. Documented honestly in ARCHITECTURE.md.
const RATE_LIMIT_PER_MINUTE = 5;
const DAILY_CAP = Number(process.env.INTAKE_DAILY_CAP ?? 100);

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
    return "Daily demo limit reached. Please use the manual form below.";
  }
  const now = Date.now();
  const hits = (hitsByIp.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (hits.length >= RATE_LIMIT_PER_MINUTE) {
    return "Too many requests. Wait a minute, or use the manual form below.";
  }
  hits.push(now);
  hitsByIp.set(ip, hits);
  dailyCount += 1;
  return null;
}

function buildPrompt(text: string): string {
  const catalogue = PROVIDERS.map(
    (p) => `${p.id}: ${p.models.map((m) => m.id).join(", ")}`,
  ).join("\n");

  return `Extract an LLM workload from the user's description.
Reply with ONLY a JSON object, no markdown, no explanation, in exactly this shape:
{
  "providerId": string,
  "modelId": string,
  "monthlyRequests": number,
  "avgInputTokens": number,
  "avgOutputTokens": number,
  "cacheablePct": number,
  "batchEligiblePct": number,
  "downgradeEligiblePct": number,
  "routingEligiblePct": number,
  "committedCapacity": boolean
}
Valid providerId and modelId pairs (use only these exact ids):
${catalogue}
Rules:
- Percentages are 0-100. Use 0 for anything not mentioned or not clearly implied.
- If requests are given per day, multiply by 30 for monthlyRequests.
- If token counts are not mentioned, estimate avgInputTokens 1000 and avgOutputTokens 500.
- committedCapacity is true only if they mention committed/reserved capacity.

User description:
"""${text}"""`;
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

  const text =
    typeof body === "object" && body !== null && "text" in body
      ? String((body as { text: unknown }).text ?? "")
      : "";

  if (text.trim().length < 10 || text.length > 2000) {
    return NextResponse.json(
      { error: "Describe your usage in a sentence or two (10-2000 characters)." },
      { status: 400 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
  if (!apiKey) {
    return NextResponse.json(
      { error: "Intake is not configured. Please use the manual form below." },
      { status: 502 },
    );
  }

  let llmText: string;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(text) }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: controller.signal,
      },
    );
    clearTimeout(timeout);

    if (!response.ok) {
        console.error("Gemini error", response.status, await response.text());
        return NextResponse.json(
            { error: "Couldn't read that — fill the form below instead." },
            { status: 502 },
        );
    }

    const data = await response.json();
    llmText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  } catch {
    return NextResponse.json(
      { error: "Couldn't read that — fill the form below instead." },
      { status: 502 },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(llmText);
  } catch {
    return NextResponse.json(
      { error: "Couldn't read that — fill the form below instead." },
      { status: 502 },
    );
  }

  const result = parseWorkload(parsedJson);
    if (!result.ok) {
        console.error("Intake validation failed:", result.error, llmText);
        return NextResponse.json(
        { error: "Couldn't read that — fill the form below instead." },
        { status: 502 },
        );
    }

  return NextResponse.json({ workload: result.value });
}
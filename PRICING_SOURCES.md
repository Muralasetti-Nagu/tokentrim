# Pricing sources

All prices are USD per 1 million tokens, standard tier, checked 17 December
2026. TokenTrim models a December 2026 snapshot; providers change prices, so
each table names its source and the assumptions made where a provider's
pricing has more dimensions than this tool models.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (checked 17 Dec 2026)

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| GPT-6.3 Astra | 8.00 | 0.40 | 40.00 | 50% off |
| GPT-6.2 Sol | 2.00 | 0.10 | 10.00 | 50% off |
| GPT-6.1 Terra | 1.00 | 0.05 | 5.00 | 50% off |
| GPT-6 Luna | 0.10 | 0.01 | 0.50 | 50% off |

Assumptions: short-context rates (prompts up to 272K input tokens);
long-context rates are higher and are not modelled. Cache-write charges
(30-minute and 12-hour writes) are not modelled — the caching lever prices
cache reads only, so caching savings are an upper bound for workloads that
rewrite their cache often.

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing (checked 17 Dec 2026)

| Model | Input | Cache read | Output | Batch |
|---|---:|---:|---:|---|
| Claude Fable 5.2 | 8.00 | 0.20 | 40.00 | 50% off |
| Claude Opus 5.5 | 4.00 | 0.20 | 20.00 | 50% off |
| Claude Sonnet 5.5 | 2.00 | 0.10 | 10.00 | 50% off |
| Claude Haiku 5.5 (prompt up to 100K) | 0.10 | 0.01 | 0.50 | 50% off |

Assumptions: Haiku 5.5 prompts over 100K tokens bill at 0.50 / 2.50 — not
modelled. Cache writes (1.25x input for 5-minute, 2x for 1-hour) are not
modelled; same upper-bound caveat as OpenAI.

## Google Gemini
Source: https://ai.google.dev/gemini-api/docs/pricing (checked 17 Dec 2026)

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| Gemini 3.1 Pro Preview (prompt up to 200K) | 2.00 | 0.20 | 12.00 | 50% off |
| Gemini 3.8 Flash | 0.75 | 0.075 | 3.75 | 50% off |
| Gemini 3.1 Flash-Lite | 0.25 | 0.025 | 1.50 | 50% off |

Assumptions: Gemini 3.8 Flash prices are promotional through 31 Dec 2026 and
double on 1 Jan 2027 (1.50 / 7.50, cached 0.15) — this snapshot uses the
December rates and will be stale in January. Pro prompts over 200K bill
4.00 / 18.00 — not modelled. Context-cache storage ($0.50 per 1M tokens per
hour for 3.8 Flash in December) is not modelled. Output prices include
thinking tokens.

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing/ (checked 17 Dec 2026)

| Model | Input (cache miss) | Input (cache hit) | Output |
|---|---:|---:|---:|
| DeepSeek V4 Pro | 1.32 | 0.044 | 3.96 |
| DeepSeek V4.1 Flash (build 1214) | 0.30 | 0.006 | 1.20 |

Assumptions: these are **peak** rates (Mon–Fri 01:00–04:00 and 06:00–10:00
UTC). Off-peak is exactly half, so TokenTrim's DeepSeek estimates are
conservative — a workload that can run off-peak pays half. DeepSeek lists no
batch discount, so the batch lever is 0% for DeepSeek rather than an invented
number.

## Mistral
Source: https://docs.mistral.ai/inference/pricing (checked 17 Dec 2026)

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| Mistral Large 4 | 0.70 | 0.07 | 2.10 | 50% off |
| Mistral Small 4 | 0.15 | not listed | 0.60 | 50% off |

Assumptions: Mistral's pricing page lists no cached-input rate for Small 4
(shown as "-"), so TokenTrim stores it as null and the caching lever reports
no saving for that model instead of guessing a rate. Some third-party tables
show $0.015; we follow the official page.

## xAI
Source: xAI developer pricing page, as read 3–7 Dec 2026 (re-confirmed against
multiple December sources 17 Dec 2026; direct page not re-opened that day)

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| Grok 4.7 | 2.00 | 0.50 | 6.00 | 20% off |
| Grok 4.3 | 1.25 | 0.20 | 2.50 | 20% off |

Assumptions: prompts under 200K tokens; at 200K or more every rate doubles
for the whole request — not modelled. Batch is 20% off, not the 50% most
providers offer, which is why the engine reads the batch rate per provider.

## What TokenTrim does not model
Cache-write charges, cache storage, long-context surcharges, regional
processing uplifts, priority/fast tiers, and tool-call fees. Every lever
saving is therefore an estimate against list prices, and the results page
says so. Committed-capacity savings use the assignment's flat 20% figure,
not a provider quote.
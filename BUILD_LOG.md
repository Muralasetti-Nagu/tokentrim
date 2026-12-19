# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 2
**Shipped today:** Read the full PDF twice. Named the product TokenTrim. Created the Next.js app, changed the homepage to a simple TokenTrim hero and checked it runs on localhost. Also made a list of people who pay for LLM APIs to message for the customer conversations.
**Learned:** This is not a normal coding test. Business files carry 25 marks and commits need 5 different days, so I cannot leave everything to the last two days.
**Stuck on:** Customer conversations look like the hardest part. I don't know anyone personally who pays for LLM APIs, so I am starting outreach today itself.
**Tomorrow:** Collect pricing from official pages of 6 providers and start the cost engine.

## Day 2 — 2026-12-17
**Hours worked:** 1
**Shipped today:** Made pricing.ts with 6 providers and their models, cached rates and batch discounts. Then made engine.ts which calculates savings from downgrade, caching, batch, routing and committed capacity. Each lever applies on the remaining cost, not the original cost, so savings don't get counted twice. Wrote 11 tests with expected values I calculated by hand first, all passing. Also added CI so GitHub runs tests and build on every push.
**Learned:** Batch discount is not same for all providers. DeepSeek has no batch discount and xAI gives only 20%, so I kept batchDiscount per provider instead of hardcoding 50%. Also Mistral Small 4 has no published cached rate, so I kept it null instead of guessing.
**Stuck on:** Vitest install failed because of @types/node version conflict. Fixed by upgrading @types/node to v22 along with vitest install.
**Tomorrow:** Build the input form and results page using this engine, and confirm each price on the official pricing pages.

## Day 3 — 2026-12-18
**Hours worked:** 1
**Shipped today:** Built the workload form with provider and model dropdowns, number inputs and percentage sliders. Built results panel with current cost, optimised cost, savings and a bar chart for each lever. Wired both in page.tsx so results update live while typing. Default example shows $700 to $346.65, saving $353.35 which matched my hand calculation. Also added PRICING_SOURCES.md with official source links and assumptions for all 6 providers.
**Learned:** State should live in the parent page because form and results are siblings. Form edits the workload, results only read it and call the engine. Also provider change must reset the model, otherwise engine gets a model from wrong provider.
**Stuck on:** Input text was white on white cards and almost invisible. Reason was dark mode giving white default text, but my cards are white. Fixed by giving inputs and results panel explicit dark text colour.
**Tomorrow:** Plain-English input using LLM with manual fallback, and email lead capture with backend.

## Day 4 — 2026-12-19
**Hours worked:** [FILL HOURS]
**Shipped today:** Built plain-English intake. First made intake.ts validator which checks LLM output against my pricing data before it reaches the engine, with 5 tests, total 16 tests passing. Then made /api/intake route which sends the description to Gemini and returns validated JSON, with rate limit 5 per minute and daily cap 100. Intake box on homepage fills the same form state, so user can see and correct numbers, and if LLM fails the manual form still works. Also built email lead capture: /api/leads validates email, stores lead in Resend audience and sends report email, rate limited 3 per hour. Tested end to end, got the report mail in my inbox. Added keys to Vercel env vars, keys are only in .env.local and Vercel, not in GitHub.
**Learned:** Validator should be built before LLM code, because LLM output cannot be trusted directly. Also a small fast model is better for extraction work, I don't need the biggest model to pull 10 numbers from a paragraph.
**Stuck on:** Intake route kept giving 502. Gemini 3.8 Flash timed out at 15 seconds and again at 45 seconds because it thinks too much on my long prompt. Gemini 2.5 Flash gave 404, no longer available to new users. Then thinkingBudget 0 config gave 400 invalid argument on newer models. Fixed by using gemini-3.5-flash-lite and removing that config, after adding server logs to see Google's real error instead of my generic 502. Also leads route gave 404 because the leads folder was never created in the project, found it by listing api folder.
**Tomorrow:** Shareable report URL with preview image, finish remaining markdown files, final checks and submit.
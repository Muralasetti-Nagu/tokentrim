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
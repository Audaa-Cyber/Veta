---
name: OpenAI-named secret may hold an OpenRouter key
description: A user-provided secret named OPENAI_API_KEY can actually contain an OpenRouter key (prefix sk-or-...), not a real OpenAI key.
---

When a user is asked for an `OPENAI_API_KEY` secret (e.g. because Replit-managed AI Integrations are unavailable, such as when the account needs an upgrade), the value they provide is not guaranteed to be a real OpenAI key. It can be an OpenRouter key instead.

**Why:** OpenRouter keys start with `sk-or-`. Passing one straight to the OpenAI SDK with the default `https://api.openai.com` baseURL fails with a generic 401 `AuthenticationError`, which looks like a bad/typo'd key rather than a wrong-provider issue.

**How to apply:** Before assuming a 401 means the key is invalid, check the key prefix. If it starts with `sk-or-`, set `baseURL: "https://openrouter.ai/api/v1"` on the OpenAI client and use OpenRouter-style model slugs (e.g. `openai/gpt-4o` instead of `gpt-4o`). Also watch for OpenRouter's low-credit 402 errors on `max_tokens` — lower the requested token budget to fit the account's available credits rather than assuming the request itself is broken. Free-tier/low-balance OpenRouter accounts can have an affordable-token ceiling that drifts down over time as credits are consumed, so a `max_tokens` value that worked before can later start failing with 402 — treat "generation suddenly stopped working" as a signal to re-check server logs for 402s before debugging the frontend.

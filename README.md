# secret-redact-pipe (Node.js 18+, Zero Dependencies, MIT)

[![CI](https://github.com/wei1212wei/secret-redact-pipe/actions/workflows/ci.yml/badge.svg)](https://github.com/wei1212wei/secret-redact-pipe/actions/workflows/ci.yml)

A zero-dependency Unix pipe CLI & Node.js 18+ library that scrubs API keys, Stripe/GitHub/AWS tokens, JWTs, Bearer headers, database credential URLs, and PEM private keys from logs or `.env` files **before** you paste them into Claude Code, Cursor, ChatGPT, or GitHub Issues.

- **Try Visually in Your Browser (100% Client-Side, Zero Upload):** [Log & Prompt Secret Redactor + .env.example Generator](https://wei1212wei.github.io/env-secret-redactor/)
- **All 30 Free Zero-Backend Dev Tools:** https://wei1212wei.github.io/

---

## 10-Second Quickstart (No `npm install` Required)

```bash
git clone https://github.com/wei1212wei/secret-redact-pipe.git
cd secret-redact-pipe

# Run unit + CLI pipe tests
node --test test/redactor.test.mjs

# Pipe any dirty crash log through stdin before copying to your AI assistant
cat server-error.log | node bin/redact.mjs

# Convert a real .env file into a safe .env.example (keeps comments, ports & booleans)
node bin/redact.mjs .env --env-example > .env.example

# Fail-closed CI / pre-paste gate (exits with code 2 if any secret was detected)
cat prompt.txt | node bin/redact.mjs --strict-check --json-summary
```

---

## What It Redacts Locally

| Category | Examples Scrubbed | Replacement |
| :--- | :--- | :--- |
| **LLM & Payment Keys** | OpenAI, Anthropic, and Stripe secret / webhook keys | `[REDACTED_API_KEY]` |
| **Cloud & Git Tokens** | GitHub classic / fine-grained PATs, AWS access keys, Slack, Google API | `[REDACTED_API_KEY]` |
| **Auth Headers & JWTs** | `Authorization: Bearer ...`, 3-segment `eyJ...` JWT payloads | `[REDACTED_BEARER]` / `[REDACTED_JWT]` |
| **Database URLs** | `postgres://user:pass@host`, `mysql://`, `mongodb+srv://`, `redis://` | `proto://user:[REDACTED_DB_PASS]@host` |
| **Private Keys** | `-----BEGIN ... PRIVATE KEY-----` PEM blocks | `[REDACTED_PRIVATE_KEY]` |
| **Optional PII (`--emails`)** | Email addresses in stack traces or headers | `[REDACTED_EMAIL]` |

---

## Programmatic Usage (ESM)

```js
import { redactText, toEnvExample } from './src/redactor.mjs';

const { output, totalMatches, counts } = redactText(rawLog, { redactEmails: true });
const { output: safeEnv } = toEnvExample(rawDotEnv);
```

---

## Companion Zero-Dependency MIT AI Guardrail Tools

- [Log & Prompt Secret Redactor (Browser UI)](https://wei1212wei.github.io/env-secret-redactor/)
- [Claude Code Hooks & Permissions Studio](https://wei1212wei.github.io/claude-hooks-builder/)
- [agent-config-doctor](https://github.com/wei1212wei/agent-config-doctor) — One-command CI auditor for `CLAUDE.md`, `AGENTS.md`, hooks, skills & MCP configs
- [git-agent-hooks](https://github.com/wei1212wei/git-agent-hooks) — Native Git `pre-commit` & `pre-push` secret/branch guardrails (zero Husky)
- [mcp-ci-inspector](https://github.com/wei1212wei/mcp-ci-inspector) — Zero-dep CI inspector catching stray `stdout` leaks in stdio MCP servers

---

## Want 50 Production AI Coding Prompts + 10 Concise Stack Rules?

Check out the **[2026 AI Coding Agent Playbook & 50-Prompt Vault](https://weiwave3.gumroad.com/l/ai-coding-vault/LAUNCH25)** (**$3.75 one-time** — 25% off $5 with code `LAUNCH25`), or grab our free `$0+` Starter Pack at https://weiwave3.gumroad.com/l/dpxrvc.

## License
MIT

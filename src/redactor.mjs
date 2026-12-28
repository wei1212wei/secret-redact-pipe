/**
 * Zero-dependency secret redactor & .env.example generator (Node.js 18+, MIT).
 * All patterns are pure regexes with zero static credential fixtures.
 */

const RULES = [
  {
    id: 'pem_private_key',
    label: 'PRIVATE_KEY',
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    replace: () => '[REDACTED_PRIVATE_KEY]'
  },
  {
    id: 'db_url',
    label: 'DATABASE_URL',
    regex: /\b(postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqp):\/\/([^:\s/@]+):([^@\s/]+)@/gi,
    replace: (_, proto, user) => `${proto}://${user}:[REDACTED_DB_PASS]@`
  },
  {
    id: 'jwt_token',
    label: 'JWT',
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{6,}\b/g,
    replace: () => '[REDACTED_JWT]'
  },
  {
    id: 'bearer_header',
    label: 'BEARER_TOKEN',
    regex: /\b(Bearer\s+)([A-Za-z0-9._~+/=-]{12,})\b/gi,
    replace: (_, prefix) => `${prefix}[REDACTED_BEARER]`
  },
  {
    id: 'prefixed_api_key',
    label: 'API_KEY',
    regex: /\b(?:sk-[a-z0-9_-]{12,}|sk_(?:live|test)_[A-Za-z0-9]{12,}|pk_(?:live|test)_[A-Za-z0-9]{12,}|whsec_[A-Za-z0-9]{12,}|gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[baprs]-[0-9A-Za-z-]{12,})\b/g,
    replace: () => '[REDACTED_API_KEY]'
  },
  {
    id: 'kv_secret',
    label: 'ASSIGNED_SECRET',
    regex: /\b([A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE_KEY|WEBHOOK_SECRET)[A-Z0-9_]*)\s*([=:])\s*(['"`]?)([^\s'"`#,;]{6,})\3/gi,
    replace: (match, key, sep, quote, val) => {
      if (val.startsWith('[REDACTED')) return match;
      return `${key}${sep}${quote}[REDACTED_${key.toUpperCase()}]${quote}`;
    }
  }
];

const EMAIL_RULE = {
  id: 'email',
  label: 'EMAIL',
  regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  replace: () => '[REDACTED_EMAIL]'
};

/**
 * Redact secrets from arbitrary log, prompt, or config text.
 * @param {string} input
 * @param {{ redactEmails?: boolean }} [options]
 * @returns {{ output: string, totalMatches: number, counts: Record<string, number> }}
 */
export function redactText(input, options = {}) {
  const { redactEmails = false } = options;
  let output = String(input ?? '');
  const counts = {};
  let totalMatches = 0;

  const activeRules = redactEmails ? [...RULES, EMAIL_RULE] : RULES;

  for (const rule of activeRules) {
    let ruleHits = 0;
    output = output.replace(rule.regex, (...args) => {
      const replacement = rule.replace(...args);
      if (replacement !== args[0]) {
        ruleHits += 1;
      }
      return replacement;
    });
    if (ruleHits > 0) {
      counts[rule.id] = ruleHits;
      totalMatches += ruleHits;
    }
  }

  return { output, totalMatches, counts };
}

/**
 * Convert a .env file into a safe .env.example template keeping keys & comments intact.
 * @param {string} envContent
 * @returns {{ output: string, keysSanitized: number }}
 */
export function toEnvExample(envContent) {
  const lines = String(envContent ?? '').split(/\r?\n/);
  let keysSanitized = 0;
  const out = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return line;
    const eq = line.indexOf('=');
    if (eq <= 0) return line;
    const key = line.slice(0, eq).trim();
    const rawVal = line.slice(eq + 1).trim();
    if (!rawVal) return `${key}=`;
    keysSanitized += 1;
    if (/^(true|false)$/i.test(rawVal)) return `${key}=${rawVal.toLowerCase()}`;
    if (/^\d{1,5}$/.test(rawVal) && /(PORT|TIMEOUT|TTL|LIMIT|MAX|MIN)/i.test(key)) {
      return `${key}=${rawVal}`;
    }
    return `${key}=your_${key.toLowerCase()}_here`;
  });
  return { output: out.join('\n'), keysSanitized };
}

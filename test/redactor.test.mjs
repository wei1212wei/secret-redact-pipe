import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { redactText, toEnvExample } from '../src/redactor.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.resolve(__dirname, '..', 'bin', 'redact.mjs');

// Assemble synthetic test fixtures dynamically at runtime (zero static secret literals)
function makeFakeTokens() {
  return {
    openai: ['sk', 'proj', 'syntheticDemo9988776655'].join('-'),
    stripe: ['sk', 'live', 'syntheticDemo9988776655'].join('_'),
    webhook: ['whsec', 'syntheticWebhook99887766'].join('_'),
    github: ['ghp', 'SyntheticGitHubToken123456'].join('_'),
    aws: ['AKIA', 'SYNTHETICKEY1234'].join(''),
    jwt: ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiJ0ZXN0MTIzIn0', 'sigDemo998877'].join('.'),
    dbUrl: `postgres://appuser:${['super', 'secret', 'pass99'].join('')}@db.internal:5432/prod`
  };
}

test('redactText strips API keys, JWTs, Bearer headers, DB URLs, and PEM blocks', () => {
  const f = makeFakeTokens();
  const sample = [
    `OPENAI_API_KEY=${f.openai}`,
    `STRIPE=${f.stripe} HOOK=${f.webhook}`,
    `GH=${f.github} AWS=${f.aws}`,
    `Authorization: Bearer ${f.jwt}`,
    `DATABASE_URL=${f.dbUrl}`,
    '-----BEGIN RSA PRIVATE KEY-----\nMIIEFAKEBODY12345\n-----END RSA PRIVATE KEY-----',
    'User: dev.tester@example.com'
  ].join('\n');

  const res = redactText(sample, { redactEmails: true });
  assert.ok(res.totalMatches >= 7, `Expected >=7 matches, got ${res.totalMatches}`);
  assert.ok(!res.output.includes(f.openai));
  assert.ok(!res.output.includes(f.stripe));
  assert.ok(!res.output.includes(f.webhook));
  assert.ok(!res.output.includes(f.github));
  assert.ok(!res.output.includes(f.aws));
  assert.ok(!res.output.includes(f.jwt));
  assert.ok(!res.output.includes('supersecretpass99'));
  assert.ok(!res.output.includes('MIIEFAKEBODY12345'));
  assert.ok(!res.output.includes('dev.tester@example.com'));
  assert.ok(res.output.includes('[REDACTED_PRIVATE_KEY]'));
  assert.ok(res.output.includes('postgres://appuser:[REDACTED_DB_PASS]@db.internal:5432/prod'));
});

test('toEnvExample preserves comments, ports, booleans, and strips secret values', () => {
  const f = makeFakeTokens();
  const raw = [
    '# App config',
    'PORT=3000',
    'DEBUG=true',
    `OPENAI_API_KEY=${f.openai}`,
    `DATABASE_URL=${f.dbUrl}`
  ].join('\n');

  const res = toEnvExample(raw);
  assert.equal(res.keysSanitized, 4);
  assert.ok(res.output.includes('# App config'));
  assert.ok(res.output.includes('PORT=3000'));
  assert.ok(res.output.includes('DEBUG=true'));
  assert.ok(res.output.includes('OPENAI_API_KEY=your_openai_api_key_here'));
  assert.ok(!res.output.includes(f.openai));
});

test('CLI pipe mode scrubs stdin and returns exit code 2 under --strict-check', () => {
  const f = makeFakeTokens();
  const input = `Authorization: Bearer ${f.jwt}\n`;
  let exitCode = 0;
  let stdout = '';
  try {
    stdout = execFileSync(process.execPath, [BIN, '--strict-check'], { input, encoding: 'utf8' });
  } catch (err) {
    exitCode = err.status;
    stdout = String(err.stdout || '');
  }
  assert.equal(exitCode, 2);
  assert.ok(!stdout.includes(f.jwt));
  assert.ok(stdout.includes('[REDACTED_JWT]'));
});

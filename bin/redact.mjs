#!/usr/bin/env node
import fs from 'node:fs';
import { redactText, toEnvExample } from '../src/redactor.mjs';

const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  process.stderr.write(
    [
      'secret-redact-pipe (v1.0.0) — Zero-dependency log & .env secret redactor',
      '',
      'Usage:',
      '  cat error.log | node bin/redact.mjs',
      '  node bin/redact.mjs <file> [--emails] [--env-example] [--strict-check] [--json-summary]',
      '',
      'Flags:',
      '  --emails        Also redact email addresses',
      '  --env-example   Convert .env input into a safe .env.example template',
      '  --strict-check  Exit with code 2 if any secret was detected (ideal for CI/hooks)',
      '  --json-summary  Write redaction counts as JSON to stderr',
      '  -h, --help      Show this help'
    ].join('\n') + '\n'
  );
  process.exit(0);
}

const redactEmails = args.includes('--emails');
const envExample = args.includes('--env-example');
const strictCheck = args.includes('--strict-check');
const jsonSummary = args.includes('--json-summary');
const fileArg = args.find((a) => !a.startsWith('-'));

let raw = '';
if (fileArg) {
  raw = fs.readFileSync(fileArg, 'utf8');
} else {
  raw = fs.readFileSync(0, 'utf8');
}

if (envExample) {
  const res = toEnvExample(raw);
  process.stdout.write(res.output);
  if (jsonSummary) {
    process.stderr.write(JSON.stringify({ mode: 'env-example', keysSanitized: res.keysSanitized }) + '\n');
  }
  process.exit(0);
}

const res = redactText(raw, { redactEmails });
process.stdout.write(res.output);

if (jsonSummary) {
  process.stderr.write(JSON.stringify({ totalMatches: res.totalMatches, counts: res.counts }) + '\n');
}

if (strictCheck && res.totalMatches > 0) {
  process.exit(2);
}

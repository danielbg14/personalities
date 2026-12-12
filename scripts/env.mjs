import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

/** Placeholder values from .env.example — replaced on first setup. */
const PLACEHOLDER_SECRETS = new Set([
  'dev-only-change-me-32chars-min!!',
  'dev-only-auth-secret-change-me',
]);

const SECRET_KEYS = ['PERSONA_ENCRYPTION_KEY', 'SESSION_SECRET'];

export const root = process.cwd();

export const ENV_FILES = ['.env', 'packages/database/.env', 'apps/game-server/.env', 'apps/web/.env.local'];

export const LOCAL_DATABASE_URL =
  'postgresql://postgres:postgres@localhost:5433/personalities?schema=public';

export function run(commandLine, env = process.env) {
  const result = spawnSync(commandLine, {
    cwd: root,
    stdio: 'inherit',
    shell: true,
    env,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

export function loadEnvFile(rel) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return;
  const text = readFileSync(abs, 'utf8');
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

export function loadAllEnvFiles() {
  for (const rel of ENV_FILES) loadEnvFile(rel);
}

export function generateSecret(byteLength = 32) {
  return randomBytes(byteLength).toString('base64url');
}

export function isPlaceholderSecret(value) {
  if (!value || !String(value).trim()) return true;
  const v = String(value).trim();
  return PLACEHOLDER_SECRETS.has(v) || v.startsWith('dev-only-');
}

/** Read a single key from an env file (does not touch process.env). */
export function getEnvKeyFromFile(rel, key) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return undefined;
  for (const raw of readFileSync(abs, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    if (line.slice(0, eq).trim() !== key) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return undefined;
}

export function ensureEnvFromExample(destRel) {
  const dest = join(root, destRel);
  const example = join(root, '.env.example');
  if (existsSync(dest)) {
    console.log(`  keep ${destRel}`);
    return;
  }
  if (!existsSync(example)) {
    console.error('missing .env.example');
    process.exit(1);
  }
  copyFileSync(example, dest);
  console.log(`  created ${destRel}`);
}

export function setEnvKey(rel, key, value) {
  const abs = join(root, rel);
  const line = `${key}="${value}"`;
  if (!existsSync(abs)) {
    writeFileSync(abs, `${line}\n`, 'utf8');
    return;
  }
  const prev = readFileSync(abs, 'utf8');
  const re = new RegExp(`^${key}=.*$`, 'm');
  if (re.test(prev)) {
    writeFileSync(abs, prev.replace(re, line), 'utf8');
  } else {
    writeFileSync(abs, `${prev.trimEnd()}\n${line}\n`, 'utf8');
  }
}

/**
 * Ensure PERSONA_ENCRYPTION_KEY + SESSION_SECRET exist and match across all env files.
 * Generates cryptographically random values when missing or still placeholders.
 */
export function ensureSecretsEverywhere() {
  for (const rel of ENV_FILES) {
    if (!existsSync(join(root, rel))) ensureEnvFromExample(rel);
  }

  const resolved = {};
  const generated = [];

  for (const key of SECRET_KEYS) {
    let good;
    for (const rel of ENV_FILES) {
      const v = getEnvKeyFromFile(rel, key);
      if (v && !isPlaceholderSecret(v)) {
        good = v;
        break;
      }
    }
    if (!good) {
      // PERSONA_ENCRYPTION_KEY needs 32+ chars; 32 bytes → ~43 base64url chars
      good = generateSecret(key === 'PERSONA_ENCRYPTION_KEY' ? 32 : 48);
      generated.push(key);
    }
    resolved[key] = good;
    process.env[key] = good;
  }

  for (const rel of ENV_FILES) {
    for (const key of SECRET_KEYS) {
      const current = getEnvKeyFromFile(rel, key);
      if (current !== resolved[key]) setEnvKey(rel, key, resolved[key]);
    }
  }

  if (generated.length) {
    console.log(`  generated ${generated.join(' + ')}`);
  } else {
    console.log('  synced secrets → all env files');
  }
}

/** Write DATABASE_URL into every app env file so web / Prisma / game-server stay aligned. */
export function writeDatabaseUrlEverywhere(databaseUrl) {
  process.env.DATABASE_URL = databaseUrl;
  for (const rel of ENV_FILES) {
    if (!existsSync(join(root, rel))) {
      ensureEnvFromExample(rel);
    }
    setEnvKey(rel, 'DATABASE_URL', databaseUrl);
  }
  ensureSecretsEverywhere();
  console.log('  synced DATABASE_URL → all env files');
}

export function parseDatabaseHost(urlString) {
  try {
    const normalized = urlString.replace(/^postgresql:/i, 'http:').replace(/^postgres:/i, 'http:');
    return new URL(normalized).hostname || 'localhost';
  } catch {
    return 'localhost';
  }
}

export function isLocalHost(hostname) {
  return (
    !hostname ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '0.0.0.0'
  );
}

export function looksLikePostgresUrl(value) {
  return /^postgres(ql)?:\/\//i.test(String(value).trim());
}

export async function ask(question) {
  const rl = createInterface({ input, output });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

export function parseDatabasePort(urlString) {
  try {
    const normalized = urlString.replace(/^postgresql:/i, 'http:').replace(/^postgres:/i, 'http:');
    const port = new URL(normalized).port;
    return Number(port || 5432);
  } catch {
    return 5432;
  }
}

/** One-shot TCP probe — true if something accepts connections. */
export function canConnect(host, port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

export function dockerAvailable() {
  const result = spawnSync('docker', ['info'], {
    cwd: root,
    stdio: 'ignore',
    shell: true,
  });
  return result.status === 0;
}

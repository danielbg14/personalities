import {
  canConnect,
  dockerAvailable,
  isLocalHost,
  loadAllEnvFiles,
  LOCAL_DATABASE_URL,
  looksLikePostgresUrl,
  parseDatabaseHost,
  parseDatabasePort,
  run,
  writeDatabaseUrlEverywhere,
} from './env.mjs';

/**
 * DB only: schema push + seed.
 *
 * Local = any Postgres on this machine (native install OR Docker).
 * Docker starts only if nothing is listening yet (or with --docker).
 *
 *   node scripts/db-setup.mjs --local
 *   node scripts/db-setup.mjs --local --docker
 *   node scripts/db-setup.mjs --local "postgresql://user:pass@localhost:5432/personalities"
 *   node scripts/db-setup.mjs --remote "postgresql://..."
 */

loadAllEnvFiles();

const args = process.argv.slice(2).filter((a) => a !== '--');
const forceRemote = args.includes('--remote') || process.env.DB_REMOTE === '1';
const forceLocal = args.includes('--local') || process.env.DB_LOCAL === '1';
const forceDocker = args.includes('--docker') || process.env.DB_DOCKER === '1';
const urlArg = args.find((a) => looksLikePostgresUrl(a));

if (forceLocal && forceRemote) {
  console.error('Use --local or --remote, not both.');
  process.exit(1);
}

function resolveLocalUrl() {
  if (urlArg) {
    if (!isLocalHost(parseDatabaseHost(urlArg))) {
      console.error('For --local, the URL must point at localhost / 127.0.0.1.');
      process.exit(1);
    }
    return urlArg.trim();
  }
  const existing = process.env.DATABASE_URL ?? '';
  if (looksLikePostgresUrl(existing) && isLocalHost(parseDatabaseHost(existing))) {
    return existing;
  }
  return LOCAL_DATABASE_URL;
}

let databaseUrl;
if (forceLocal) {
  databaseUrl = resolveLocalUrl();
} else if (forceRemote) {
  databaseUrl = urlArg ?? process.env.DATABASE_URL ?? '';
  if (!looksLikePostgresUrl(databaseUrl) || isLocalHost(parseDatabaseHost(databaseUrl))) {
    console.error('Remote setup requires a hosted DATABASE_URL.');
    console.error('Example: pnpm db:setup:remote "postgresql://USER:PASS@HOST/db?sslmode=require"');
    process.exit(1);
  }
} else {
  databaseUrl = urlArg ?? process.env.DATABASE_URL ?? LOCAL_DATABASE_URL;
}

const host = parseDatabaseHost(databaseUrl);
const port = parseDatabasePort(databaseUrl);
const local = isLocalHost(host);

console.log(`→ DB: ${host}:${port} (${local ? 'local' : 'remote'})`);
writeDatabaseUrlEverywhere(databaseUrl);

if (local) {
  const alreadyUp = await canConnect(host, port);
  if (alreadyUp && !forceDocker) {
    console.log('→ Postgres already listening — skipping Docker');
  } else if (forceDocker || !alreadyUp) {
    if (!dockerAvailable()) {
      if (alreadyUp) {
        console.log('→ Postgres already listening (Docker not required)');
      } else {
        console.error('');
        console.error(`✗ No Postgres on ${host}:${port} and Docker is not available.`);
        console.error('  Options:');
        console.error('  1) Install Postgres locally, create database personalities');
        console.error('     then: pnpm db:setup:local');
        console.error('  2) Install Docker Desktop and re-run (starts a container)');
        console.error('  3) Use remote: pnpm bootstrap:remote');
        console.error('');
        process.exit(1);
      }
    } else {
      console.log(forceDocker ? '→ docker compose up (--docker)' : '→ no Postgres — starting Docker');
      run('pnpm db:up');
    }
  }
} else {
  console.log('→ skipping Docker (remote)');
}

console.log('→ wait for Postgres');
run('pnpm db:wait');
console.log('→ prisma db push');
run('pnpm db:push');
console.log('→ seed');
run('pnpm db:seed');
console.log('✓ database ready');

import {
  ask,
  ensureEnvFromExample,
  ensureSecretsEverywhere,
  ENV_FILES,
  isLocalHost,
  loadAllEnvFiles,
  LOCAL_DATABASE_URL,
  looksLikePostgresUrl,
  parseDatabaseHost,
  run,
  writeDatabaseUrlEverywhere,
} from './env.mjs';

/**
 * Full project setup — local or remote Postgres.
 *
 *   pnpm bootstrap
 *   pnpm bootstrap:local
 *   pnpm bootstrap:local --docker
 *   pnpm bootstrap:local "postgresql://user:pass@localhost:5432/personalities"
 *   pnpm bootstrap:remote
 *   pnpm bootstrap:remote "postgresql://..."
 *
 * Interactive flow: choose mode → install → env → DB → seed → build
 */

const args = process.argv.slice(2).filter((a) => a !== '--');
const flagLocal = args.includes('--local') || process.env.DB_LOCAL === '1';
const flagRemote = args.includes('--remote') || process.env.DB_REMOTE === '1';
const flagDocker = args.includes('--docker') || process.env.DB_DOCKER === '1';
const urlArg = args.find((a) => looksLikePostgresUrl(a));
const skipInstall = args.includes('--skip-install');
const skipBuild = args.includes('--skip-build');

async function chooseMode() {
  if (flagLocal && !flagRemote) return 'local';
  if (flagRemote && !flagLocal) return 'remote';
  if (urlArg && !isLocalHost(parseDatabaseHost(urlArg))) return 'remote';
  if (urlArg && isLocalHost(parseDatabaseHost(urlArg))) return 'local';

  console.log('');
  console.log('  Personalities setup — choose database:');
  console.log('    1) Local   (Postgres on this machine; Docker only if needed)');
  console.log('    2) Remote  (Neon / Supabase / Railway / …)');
  console.log('');
  const answer = await ask('  Choice [1/2]: ');
  if (answer === '2' || /^r/i.test(answer)) return 'remote';
  if (answer === '1' || /^l/i.test(answer) || answer === '') return 'local';
  console.error('  Answer with 1 or 2.');
  process.exit(1);
}

async function resolveLocalUrl() {
  loadAllEnvFiles();
  if (urlArg) {
    if (!isLocalHost(parseDatabaseHost(urlArg))) {
      console.error('  For local, the URL must point at localhost.');
      process.exit(1);
    }
    return urlArg.trim();
  }
  const existing = process.env.DATABASE_URL ?? '';
  if (looksLikePostgresUrl(existing) && isLocalHost(parseDatabaseHost(existing))) {
    console.log('  using existing local DATABASE_URL');
    return existing;
  }
  return LOCAL_DATABASE_URL;
}

async function resolveRemoteUrl() {
  loadAllEnvFiles();
  if (urlArg) return urlArg.trim();

  const existing = process.env.DATABASE_URL ?? '';
  if (looksLikePostgresUrl(existing) && !isLocalHost(parseDatabaseHost(existing))) {
    console.log(`  using existing remote DATABASE_URL (${parseDatabaseHost(existing)})`);
    return existing;
  }

  console.log('');
  console.log('  Paste a Postgres connection string.');
  console.log('  Tip: Neon / Supabase usually need ?sslmode=require');
  console.log('');
  const pasted = await ask('  DATABASE_URL: ');
  if (!looksLikePostgresUrl(pasted)) {
    console.error('  Expected a postgres:// or postgresql:// URL.');
    process.exit(1);
  }
  if (isLocalHost(parseDatabaseHost(pasted))) {
    console.error('  That URL is localhost — use pnpm bootstrap:local.');
    process.exit(1);
  }
  return pasted.trim();
}

async function main() {
  console.log('→ Personalities bootstrap');

  // Ask first (before install), matching README
  const mode = await chooseMode();
  const url = mode === 'local' ? await resolveLocalUrl() : await resolveRemoteUrl();

  console.log('→ env files');
  for (const rel of ENV_FILES) ensureEnvFromExample(rel);
  ensureSecretsEverywhere();
  writeDatabaseUrlEverywhere(url);

  if (!skipInstall) {
    console.log('→ pnpm install');
    run('pnpm install');
  }

  if (mode === 'local') {
    console.log('→ mode: LOCAL Postgres (native, or Docker if needed)');
    run(flagDocker ? 'pnpm db:setup:local -- --docker' : 'pnpm db:setup:local');
  } else {
    console.log('→ mode: REMOTE');
    run('pnpm db:setup:remote');
  }

  if (!skipBuild) {
    console.log('→ build workspace packages');
    run('pnpm exec turbo run build --filter=./packages/*');
  }

  console.log('');
  console.log('✓ done — next: pnpm dev');
  console.log('');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

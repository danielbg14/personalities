import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();

const PATHS = [
  'node_modules',
  '.turbo',
  'apps/web/node_modules',
  'apps/web/.next',
  'apps/web/.turbo',
  'apps/web/tsconfig.tsbuildinfo',
  'apps/web/next-env.d.ts',
  'apps/game-server/node_modules',
  'apps/game-server/dist',
  'apps/game-server/.turbo',
  'packages/database/node_modules',
  'packages/database/dist',
  'packages/database/.turbo',
  'packages/game-logic/node_modules',
  'packages/game-logic/dist',
  'packages/game-logic/.turbo',
  'packages/shared/node_modules',
  'packages/shared/dist',
  'packages/shared/.turbo',
  '.env',
  'apps/web/.env.local',
  'apps/game-server/.env',
  'packages/database/.env',
];

function remove(rel) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return;
  rmSync(abs, { recursive: true, force: true });
  console.log(`removed ${rel}`);
}

console.log('→ cleaning project…');

const docker = spawnSync('docker compose down -v', {
  cwd: root,
  stdio: 'inherit',
  shell: true,
  env: process.env,
});
if (docker.error || docker.status !== 0) {
  console.warn('docker compose down skipped or failed (is Docker running?)');
}

for (const p of PATHS) remove(p);

console.log('✓ clean done');

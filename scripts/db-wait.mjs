import net from 'node:net';

/**
 * Poll TCP until Postgres accepts connections on DATABASE_URL host/port
 * (Docker --wait alone is often not enough on Windows port proxy).
 */
const DEFAULT_URL = 'postgresql://postgres:postgres@localhost:5432/personalities';
const url = new URL((process.env.DATABASE_URL ?? DEFAULT_URL).replace(/^postgresql:/, 'http:'));
const host = url.hostname || 'localhost';
const port = Number(url.port || 5432);
const timeoutMs = Number(process.env.DB_WAIT_TIMEOUT_MS ?? 60_000);
const intervalMs = Number(process.env.DB_WAIT_INTERVAL_MS ?? 1000);
const settleMs = Number(process.env.DB_WAIT_MS ?? 2000);

function canConnect() {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(1500);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

const started = Date.now();
console.log(`→ waiting for Postgres at ${host}:${port}…`);

while (Date.now() - started < timeoutMs) {
  if (await canConnect()) {
    console.log(`→ connected; settling ${settleMs}ms…`);
    await new Promise((r) => setTimeout(r, settleMs));
    console.log('✓ database ready');
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, intervalMs));
}

console.error(`✗ timed out after ${timeoutMs}ms waiting for ${host}:${port}`);
process.exit(1);

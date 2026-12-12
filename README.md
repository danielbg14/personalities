# Personalities

1v1 multiplayer personality guessing game with free-form conversation. Question → answer with role swap, server-authoritative turns, 60s timer.

**Status:** MVP 1.1 — local play ready (not production-deployed)  
**UI language:** Bulgarian

## Spec

See [`docs/`](./docs/) — especially [`GAME_RULES.md`](./docs/GAME_RULES.md) and [`ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

## Core loop

1. Both ready → host starts → secret personas dealt (you see the opponent’s word).
2. Asker sends **one** question and waits.
3. Opponent answers → **roles swap** (they become the asker).
4. Repeat until a correct guess or max turns (draw).
5. History unlocks after the game ends.

UI phases: `ask` → `wait` → `answer` → …  
Conversation lives in a fixed chat (scrolls).

## Stack

| Layer | Tech |
|-------|------|
| Web | Next.js + Tailwind |
| Game server | Node.js + Socket.IO |
| Database | PostgreSQL + Prisma |
| Shared | types, Zod, socket events, game-logic |

## Requirements

- Node.js ≥ 20 (see `.nvmrc`)
- pnpm 9+
- **Local DB:** installed Postgres **or** Docker Desktop  
- **Remote DB:** URL from Neon / Supabase / Railway or another provider

## Install (pick one)

### Local database

```bash
pnpm bootstrap:local
```

Asks how to run local Postgres:

1. **Docker** — starts via `docker compose`
2. **Already installed** — uses Postgres already listening on this machine

Non-interactive shortcuts:

```bash
pnpm bootstrap:local -- --docker
pnpm bootstrap:local -- --native
pnpm bootstrap:local "postgresql://user:pass@localhost:5432/personalities"
```

### Remote database (Neon / Supabase / …)

```bash
pnpm bootstrap:remote
```

Paste a connection string when prompted (usually with `?sslmode=require`), or pass it directly:

```bash
pnpm bootstrap:remote "postgresql://USER:PASS@HOST/db?sslmode=require"
```

### Interactive

```bash
pnpm bootstrap
```

Asks `1) Local` or `2) Remote`. If Local, asks Docker vs already installed. Then: install → env (auto-generates `PERSONA_ENCRYPTION_KEY` + `SESSION_SECRET`) → DB → seed → build.

> **Do not** use `pnpm setup` — that is a built-in pnpm command.

Clean and restart: `pnpm fresh:local` or `pnpm fresh:remote`.

## Development

```bash
pnpm dev
```

Turbo builds workspace packages (`shared`, `game-logic`, `database`) first, then starts web + game-server.

- Web: http://localhost:3000  
- Game server: http://localhost:4001/health  

For remote testing (e.g. Cloudflare quick tunnels), expose **both** `:3000` and `:4001`, set `NEXT_PUBLIC_GAME_SERVER_URL` / `CLIENT_ORIGIN` to the public URLs, and keep `allowedDevOrigins` for `*.trycloudflare.com`.

## Two-browser checklist

1. Open two windows (or normal + incognito).
2. In each: **Start game** (guest) or register / sign in.
3. Window A: **Create room** → copy the code.
4. Window B: **Join** with the code.
5. Both mark **Ready** (for “Own personality”: enter a word for the opponent).
6. Host presses **Start**.
7. Play: one question → answer → role swap; guess on your ask phase; 60s timer.
8. Correct guess → results + unlocked history.
9. Profile shows W/L/D after finished games.

## Admin panel

Catalog editor for personalities (create / edit / delete, image URL, crop focus):

1. Set `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `.env` (see `.env.example`).
2. Open [http://localhost:3000/admin/login](http://localhost:3000/admin/login).
3. Manage entries at `/admin/personalities`.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm bootstrap` | Ask local/remote (then Docker/native) → full setup |
| `pnpm bootstrap:local` | Full setup with local Postgres (asks Docker vs installed) |
| `pnpm bootstrap:remote` | Full setup with hosted Postgres |
| `pnpm fresh:local` / `fresh:remote` | Clean + bootstrap |
| `pnpm clean` | Remove node_modules, builds, env, Docker volume |
| `pnpm dev` | Web + game-server |
| `pnpm db:setup:local` | DB only (existing Postgres or Docker) |
| `pnpm db:setup:local:docker` | DB only, force Docker |
| `pnpm db:setup:local:native` | DB only, already-installed Postgres |
| `pnpm db:setup:remote` | DB only (remote URL) |

## Critical tests covered

- Out-of-turn question rejected; second question in same turn rejected  
- Answer hands the turn to the other player  
- Wrong / correct guess  
- Duplicate client event id  
- Skip / timer expiry advances turn  
- Max turns → draw  
- Own personality hidden during play; unlocked after end  
- Crypto round-trip for persona names  

## Out of scope (later)

Production deploy (Vercel/VPS), Redis adapter, 3+ players, rate limiting / CSRF hardening.
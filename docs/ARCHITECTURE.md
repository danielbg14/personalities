# Personalities – Architecture (MVP 1.0)

## Monorepo layout

```
personalities/
├── apps/
│   ├── web/                 # Next.js (App Router) – UI + REST/auth API routes
│   └── game-server/         # Node.js – Socket.IO + Game Engine
├── packages/
│   ├── database/            # Prisma schema & client + BG word seed
│   ├── shared/              # types, zod schemas, socket event names
│   └── game-logic/          # Pure game rules (turns, guess normalize, crypto)
├── scripts/                 # clean / bootstrap / db-setup / env / db-wait
├── docs/
├── docker-compose.yml       # Local PostgreSQL (healthcheck)
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

## Principles

1. **Server authority** – clients never decide win/lose, timers, or word visibility.
2. **PostgreSQL is source of truth** for durable game state; Socket.IO memory is ephemeral.
3. **Single game-server instance** for MVP; Redis adapter later if scaled.
4. **Shared packages** keep web and game-server aligned on events and types.
5. **game-logic is pure** – unit-testable without sockets or DB.

## Runtime split

```
Browser (Next.js)
    │  HTTPS (auth, rooms, profiles)
    ▼
apps/web
    │
    │  WSS (gameplay)
    ▼
apps/game-server ──► Game Engine ──► packages/game-logic
         │
         ▼
   packages/database (Prisma) ──► PostgreSQL
```

## Game status vs turn phase

Game `status` (persisted): `WAITING` → `READY` → `PLAYER_TURN` → `FINISHED` | `DRAW` | `CANCELLED`.

Within `PLAYER_TURN`, each client derives a **turn phase** for the local player:

| Phase | Who | UI |
|-------|-----|-----|
| `ask` | Current asker | Question + guess inputs |
| `wait` | The other player / asker after sending Q | No composer |
| `answer` | Non-asker while a question is pending | Answer input |

After a valid answer, the engine advances the turn (former answerer becomes asker).

## Turn lifecycle

1. Server sets `turnStartedAt` and `turnEndsAt = started + 60s`.
2. Emits `game:turn_started` / `game:state`.
3. Client renders countdown from `turnEndsAt` (display only).
4. Every action validates `now < turnEndsAt`.
5. One question max per turn; answer auto-advances; skip/timer also advance (or draw at `maxTurns`).

## Live UI notes

- Conversation is shown in a **fixed-height chat box** (scroll inside), not an infinitely growing page.
- Live updates use `game:state` (full snapshot). Do **not** emit full `PlayerView` as `game:message` — that caused bogus “Система” chat rows.

## Live vs history

- **Live Conversation** – messages for the active game via state sync.
- **Game History** – full archive unlocked only after `FINISHED` / `DRAW`.

## Security notes

- Opponent word visible; own word encrypted at rest (`GamePersona.encryptedName`), checked only by Game Engine.
- Guess validation only on server.
- Reject third player joining a full room.
- Reject questions/guesses off-turn; reject a second question in the same turn.
- Idempotent handling of duplicate client event ids.
- Reconnect via `game:reconnect` / `game:request_state`.
- Production requires `SESSION_SECRET` and `PERSONA_ENCRYPTION_KEY` (no hardcoded fallbacks when `NODE_ENV=production`).
- Dev tunnels: set `allowedDevOrigins` for `*.trycloudflare.com` and use `/api/auth/socket-token` (short-lived socket JWT, not the session cookie) for Socket.IO auth across origins.

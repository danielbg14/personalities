# Personalities – Development Roadmap & Task Breakdown

## Phase 1 – Project Foundation ✅

- [x] Git repository initialized (local)
- [x] pnpm workspace + Turborepo
- [x] `apps/web` – Next.js + TypeScript + Tailwind
- [x] `apps/game-server` – Node.js + TypeScript entrypoint
- [x] `packages/database` – Prisma schema + client export
- [x] `packages/shared` – types, schemas, socket event constants
- [x] `packages/game-logic` – normalizeGuess, turns helpers + tests
- [x] `.env.example`, root scripts (`bootstrap` / `fresh` / `clean`), README
- [x] CI: lint + typecheck + test + build on PR
- [x] Push to GitHub remote `personalities`

## Phase 2 – UI/UX ✅

- [x] Design tokens / CSS variables (BG-first brand)
- [x] Landing page (auth-aware CTAs + game preview)
- [x] Auth screens (login / register / guest)
- [x] Create room + lobby
- [x] Game screen (chat-like layout, turn modes)
- [x] Results screen
- [x] Responsive layout

## Phase 3 – Authentication & Rooms ✅

- [x] Guest identity cookies/session
- [x] Registered accounts (hash passwords)
- [x] Room create + unique codes
- [x] Join / ready / leave
- [x] Reject 3rd player
- [x] Wire lobby UI to API

## Phase 4 – Core Game Engine ✅

- [x] Word assignment (random / category / custom)
- [x] Encrypt + store `GamePersona`
- [x] Turn start/end FSM
- [x] Free-text question / answer persistence
- [x] Guess normalize + check
- [x] 60s server timer (`turnEndsAt`)
- [x] Win / draw / cancel
- [x] Engine unit tests (no browser)

## Phase 5 – Real-time Multiplayer ✅

- [x] Socket.IO server + client hooks
- [x] Sync messages / turns / timer warnings
- [x] Persist every accepted event
- [x] Reconnect + `game:request_state`
- [x] Duplicate event protection
- [x] Connect game UI to sockets

## Phase 6 – Profiles & Statistics ✅

- [x] Finished-game history unlock
- [x] UserStatistics aggregates
- [x] Profile settings + avatar
- [x] Guest → account conversion

## Phase 7 – Testing & local polish ✅

- [x] Unit + integration suites for critical scenarios
- [x] Two-player manual checklist (README)
- [x] Security checks in engine/API (word leak, off-turn, history early access)
- [x] Short-lived socket JWT; production secret enforcement on game-server
- [ ] Production deploy (Vercel / VPS)

## Post-MVP playtest adjustments (kept in docs)

- Alternating Q&A: one question → answer → automatic role swap (`TurnPhase`: ask / wait / answer)
- `FIXED_ASKER` play mode + rematch in the same lobby
- Fixed-height chat box for live conversation; opponent-only typing indicator
- Socket sync via `game:state` only for chat (avoid fake “Система” rows from mis-emitted views)
- Cloudflare quick-tunnel friendly: `allowedDevOrigins`, short-lived `/api/auth/socket-token`
- Bootstrap: local (native Postgres or Docker fallback) / remote; auto-generated secrets

## Critical test scenarios

| Scenario | Expected | Covered |
|----------|----------|---------|
| Third player joins | Rejected | API smoke |
| Question off-turn | Rejected | Engine test |
| Correct guess | Immediate win | Engine test |
| Wrong guess | Same turn continues | Engine test |
| Timer expires | Next turn | Engine test |
| Max turns reached | Draw | Engine test |
| Disconnect | Reconnect possible | Socket reconnect handlers |
| View own secret persona mid-game | Denied | Engine test |
| History before end | Denied | API 403 |
| Duplicate Socket/client event | Processed once | Engine test |

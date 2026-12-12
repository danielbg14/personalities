# Personalities – HTTP API (MVP outline)

REST lives primarily in `apps/web` (Next.js route handlers). Realtime gameplay uses Socket.IO on `apps/game-server`.

## Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| POST | `/api/auth/guest` | Create / refresh guest identity |
| POST | `/api/auth/convert-guest` | Convert guest session to account |
| GET | `/api/auth/me` | Current session user (or `null`) |
| GET | `/api/auth/socket-token` | Short-lived JWT for Socket.IO (`purpose: "socket"`, ~2m) |

## Rooms

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/rooms` | Create room (returns join code) |
| GET | `/api/rooms/:code` | Room lobby state |
| POST | `/api/rooms/:code/join` | Join by code (reject if full) |
| POST | `/api/rooms/:code/ready` | Toggle ready (+ optional custom word) |
| POST | `/api/rooms/:code/leave` | Leave lobby |
| PATCH | `/api/rooms/:code/settings` | Host room settings (word mode, etc.) |

## Games

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/games/:id` | Public game metadata (opponent word after start; never own secret mid-game) |
| GET | `/api/games/:id/history` | Full history — only after finished (`403` before end) |

## Profile & misc

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/profile` | Current user + stats |
| PATCH | `/api/profile` | Update profile |
| GET | `/api/profile/games` | Past games list |
| GET | `/api/categories` | Word categories for lobby |

Detailed request/response shapes live in `packages/shared` (Zod) and `apps/web/src/lib/dto.ts`.

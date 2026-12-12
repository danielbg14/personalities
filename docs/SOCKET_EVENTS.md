# Personalities – Socket.IO Events

All gameplay events are authoritative on the game-server. Clients never trust local timer or local win checks.

## Client → Server

| Event | Purpose |
|-------|---------|
| `game:join` | Join socket rooms for a game (after auth) |
| `game:start` | Host starts a READY game |
| `game:question` | Send one free-text question (asker, once per turn) |
| `game:answer` | Send free-text answer (non-asker); **auto-advances turn** |
| `game:guess` | Submit a guess (asker only) |
| `game:end_turn` | Skip turn without asking |
| `game:reconnect` | Restore connection to an in-progress game |
| `game:request_state` | Fetch authoritative game state snapshot |

Auth: short-lived socket JWT (`purpose: "socket"`, ~2m) from `GET /api/auth/socket-token` via `handshake.auth.token`. The httpOnly session cookie is never returned to JS. Cookie-based auth is still accepted when the browser sends `personalities_session` to the game-server.

## Server → Client

| Event | Purpose |
|-------|---------|
| `game:state` | **Primary sync** — full `PlayerView` (messages, phase, timer, words visibility) |
| `game:turn_started` | Turn changed (also followed by `game:state`) |
| `game:turn_ending` | Soft warning near expiry |
| `game:turn_expired` | Timer expired; turn skipped |
| `game:guess_result` | Guess checked (`correct`, remaining time, etc.) |
| `game:finished` | Game over (winner or draw) |
| `game:history_unlocked` | Full archive available |
| `game:message` | Optional single message — **must** be `{ type, content, playerId, ... }` only; never a full state object |

## Sync rule

After question / answer / guess / end-turn, the server emits `game:state` (and turn events when the asker changes). The web client refreshes from `game:state` / REST. Emitting a full view as `game:message` creates fake chat rows labeled “Система”.

## Example payloads

### Question

```json
{ "gameId": "...", "content": "Живо същество ли съм?", "clientEventId": "uuid" }
```

### Answer

```json
{ "gameId": "...", "content": "Да, живо същество си.", "clientEventId": "uuid" }
```

### Guess result (incorrect)

```json
{
  "correct": false,
  "message": "Не е правилно!",
  "remainingTime": 24
}
```

Incorrect guesses do **not** change whose turn it is. A successful answer **does** switch the asker. All accepted events are persisted in PostgreSQL.

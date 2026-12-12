# Personalities – Product Specification (MVP 1.0)

**Status:** MVP 1.0 implemented (local)  
**Language (MVP UI):** Bulgarian, with i18n-ready architecture

## Product

Personalities is a real-time 1v1 word-guessing conversation game. Each player sees the opponent's secret persona and must discover their own word by asking free-text questions. The server owns game state; secret personas are never exposed to their owners before the end.

## Core loop

1. Create or join a room (guest or registered).
2. Both players ready → game starts, words assigned.
3. Alternating turns with free-text Q&A and guesses.
4. Win on correct guess, or draw after 20 turns.
5. Full history unlocks after the game ends.

## Users

### Guest

- Auto-generated or custom nickname
- Create / join rooms by code
- Full gameplay
- No persistent history or rankings

### Registered

- Username, email, password, avatar
- Statistics (W/L/D, average turns to win)
- Game history
- Guest → account conversion without losing eligible stats

## Word modes

| Mode | Description |
|------|-------------|
| Random | Server picks from the word bank |
| Category | Random word from a selected category |
| Custom | Players supply words (validated, no duplicates) |

## Configuration (final)

| Parameter | Value |
|-----------|-------|
| Game type | 1v1 |
| Gameplay | Turn-based |
| Questions | Free text |
| Answers | Free text |
| Guesses | Anytime on own turn |
| Turn duration | 60 seconds |
| Max turns | 20 total |
| End | Win or draw |
| History | After finish |
| Words | Random / Category / Custom |
| Users | Guest + Accounts |
| Realtime | Socket.IO |
| Database | PostgreSQL |
| Frontend | Next.js |
| Backend | Node.js Game Server |

## Scope matrix

| In 1.0 | Out of 1.0 |
|--------|------------|
| 1v1 games | 3+ players |
| Guest mode | Friends system |
| Profiles | Public social profiles |
| Random words | AI-generated words |
| Categories | User-defined categories |
| Custom personas | Public user word bank |
| Live conversation | Voice chat |
| Timer | Video |
| Game history | Animated replay |
| Basic stats | Advanced leaderboards |

## Infrastructure (MVP)

| Layer | Choice |
|-------|--------|
| Frontend | Vercel (Next.js) |
| Game server | Docker VPS (Node + Socket.IO + Nginx + WSS) |
| Database | Neon (PostgreSQL) |
| Monitoring | Sentry |
| Cache / adapter | No Redis in 1.0 (single game-server instance) |

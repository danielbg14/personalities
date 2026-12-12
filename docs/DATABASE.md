# Personalities – Database (PostgreSQL + Prisma)

## Core models (gameplay)

### Game

```prisma
model Game {
  id              String     @id @default(uuid())
  roomId          String     // many games per room (rematch)
  status          GameStatus
  currentPlayerId String?
  currentTurn     Int        @default(1)
  maxTurns        Int        @default(20)
  turnStartedAt   DateTime?
  turnEndsAt      DateTime?
  winnerId        String?
  personaMode        PersonaSource @default(RANDOM)
  playMode        PlayMode   @default(ALTERNATING)
  startedAt       DateTime?
  endedAt         DateTime?

  turns           GameTurn[]
  words           GamePersona[]
  players         GamePlayer[]
  messages        GameMessage[]

  @@index([roomId, createdAt])
}
```

### GameTurn

```prisma
model GameTurn {
  id         String         @id @default(uuid())
  gameId     String
  playerId   String
  turnNumber Int
  startedAt  DateTime
  endedAt    DateTime?
  endReason  TurnEndReason?

  game       Game           @relation(fields: [gameId], references: [id])

  @@unique([gameId, turnNumber])
}
```

### GameMessage

```prisma
model GameMessage {
  id        String      @id @default(uuid())
  gameId    String
  turnId    String
  playerId  String
  type      MessageType
  content   String
  createdAt DateTime    @default(now())

  game      Game        @relation(fields: [gameId], references: [id])

  @@index([gameId, createdAt])
}
```

### GamePersona

```prisma
model GamePersona {
  id            String     @id @default(uuid())
  gameId        String
  playerId      String
  wordId        String?
  encryptedName String
  source        PersonaSource
  solvedAtTurn  Int?       // FIXED_ASKER: turn when this player guessed correctly

  game          Game       @relation(fields: [gameId], references: [id])

  @@unique([gameId, playerId])
}
```

## Enums

```prisma
enum PlayMode {
  ALTERNATING
  FIXED_ASKER
}

enum GameStatus {
  WAITING
  READY
  IN_PROGRESS
  PLAYER_TURN
  FINISHED
  DRAW
  CANCELLED
}

enum MessageType {
  QUESTION
  ANSWER
  SYSTEM
  GUESS
}

enum TurnEndReason {
  END_TURN
  TIMER_EXPIRED
  CORRECT_GUESS
  GAME_ENDED
}

enum PersonaSource {
  RANDOM
  CATEGORY
  CUSTOM
}
```

## Supporting models

- `User` – registered accounts
- `GameRoom` – lobby / join codes
- `GamePlayer` – seat in a game/room
- `Word` / `Category` – word bank (seeded ~500 Bulgarian words across 6 categories via `packages/database/prisma/seed.ts`)
- `UserStatistics` – W/L/D and aggregates

Messages, turns, and outcomes are always persisted — Socket.IO memory is not the store of record.

## Setup (two paths)

| Command | What it does |
|---------|----------------|
| `pnpm bootstrap:local` | Install + local Postgres + push + seed + build |
| `pnpm bootstrap:remote` | Install + remote URL + push + seed + build |
| `pnpm bootstrap` | Interactive: 1) local or 2) remote |

**Local** does not require Docker: if Postgres is already listening on `localhost`, it is used directly. Docker starts only when nothing is reachable (or via `pnpm db:setup:local:docker`).

DB only:

```bash
pnpm db:setup:local
pnpm db:setup:local "postgresql://user:pass@localhost:5432/personalities"
pnpm db:setup:remote "postgresql://USER:PASS@HOST/db?sslmode=require"
```

`DATABASE_URL` is written into `.env`, `packages/database/.env`, `apps/web/.env.local`, and `apps/game-server/.env` automatically.

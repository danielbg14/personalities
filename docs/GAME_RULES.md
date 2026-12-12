# Personalities – Game Rules (MVP 1.1)

## Overview

| Parameter | Value |
|-----------|-------|
| Players | 2 (1v1) |
| Turn length | 60 seconds |
| Max turns | 20 total |
| Questions / answers | Free text — **one question per turn** |
| Play modes | `ALTERNATING` (default) · `FIXED_ASKER` |
| Win condition | See play modes below |
| Draw | Max turns / both solved on same turn (mode-dependent) |
| Rematch | Same lobby code; finished game archived, new WAITING game |

## Play modes

### ALTERNATING (default)

After each answer, roles swap. First correct guess wins.

### FIXED_ASKER

One player keeps asking until they guess correctly, then the opponent becomes asker. Winner is who needed fewer turns to solve (tie → draw).

## Final rules

1. Each player receives a secret persona.
2. Players see the **opponent's** word (never their own before the end).
3. A randomly chosen player starts as the asker.
4. The asker sends **exactly one** free-text question, then waits.
5. The opponent answers with free text.
6. **ALTERNATING:** after the answer, roles swap. **FIXED_ASKER:** asker keeps asking until they solve, then handoff.
7. On ask phase, a player may also guess their own secret persona (before or instead of asking).
8. Every turn has a **60-second** limit covering ask + answer + optional guesses.
9. Correct guess: ends the game in ALTERNATING; in FIXED_ASKER records `solvedAtTurn` and may hand off.
10. Reaching the maximum number of turns ends the game in a draw (if still unfinished).
11. Full conversation history is revealed only after the game ends.
12. Rematch keeps the same room/code and creates a new game under it.

## Turn model (Q&A exchange)

Flow repeats until win/draw:

```
Asker asks (1 question) → waits
Opponent answers
→ roles swap (former opponent is now asker)
```

Client UI phases (`TurnPhase`):

| Phase | Meaning |
|-------|---------|
| `ask` | Your turn to ask (or guess / skip) |
| `wait` | Waiting for the other player (no chat input) |
| `answer` | You must answer their question |

Also ends a turn if:

- the asker skips voluntarily (`game:end_turn`), or
- the 60-second timer expires.

Only the asker may ask or guess. Only the non-asker may answer while a question is pending.

## Guess validation (deterministic)

Normalize Unicode, trim whitespace, strip punctuation, compare case-insensitively.

Examples for secret persona `Жираф`:

| Guess | Result |
|-------|--------|
| жираф | correct |
| Жираф | correct |
| ЖИРАФ! | correct |
| Жирафи | incorrect |

No AI / fuzzy semantic matching in MVP.

## Word sources

- Random
- Category
- Custom (with duplicate-word checks)

## Out of scope

3+ players, friends system, AI word generation, voice/video, animated replay, advanced leaderboards, production deploy.

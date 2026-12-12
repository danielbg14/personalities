export const SOCKET_EVENTS = {
  CLIENT: {
    QUESTION: 'game:question',
    ANSWER: 'game:answer',
    GUESS: 'game:guess',
    END_TURN: 'game:end_turn',
    TYPING: 'game:typing',
    RECONNECT: 'game:reconnect',
    REQUEST_STATE: 'game:request_state',
  },
  SERVER: {
    MESSAGE: 'game:message',
    TURN_STARTED: 'game:turn_started',
    TURN_ENDING: 'game:turn_ending',
    TURN_EXPIRED: 'game:turn_expired',
    GUESS_RESULT: 'game:guess_result',
    TYPING: 'game:typing',
    FINISHED: 'game:finished',
    HISTORY_UNLOCKED: 'game:history_unlocked',
    STATE: 'game:state',
  },
} as const;

export type ClientSocketEvent =
  (typeof SOCKET_EVENTS.CLIENT)[keyof typeof SOCKET_EVENTS.CLIENT];

export type ServerSocketEvent =
  (typeof SOCKET_EVENTS.SERVER)[keyof typeof SOCKET_EVENTS.SERVER];

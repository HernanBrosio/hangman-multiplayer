CREATE TABLE game_sessions (
    id                   BIGSERIAL    PRIMARY KEY,
    room_id              BIGINT       NOT NULL REFERENCES rooms(id),
    status               VARCHAR(20)  NOT NULL DEFAULT 'IN_PROGRESS',
    current_turn_user_id BIGINT       NOT NULL REFERENCES users(id),
    winner_user_id       BIGINT       REFERENCES users(id),
    created_at           TIMESTAMP    NOT NULL DEFAULT NOW(),
    finished_at          TIMESTAMP
);

CREATE TABLE player_game_states (
    id                  BIGSERIAL    PRIMARY KEY,
    session_id          BIGINT       NOT NULL REFERENCES game_sessions(id),
    user_id             BIGINT       NOT NULL REFERENCES users(id),
    word                VARCHAR(50)  NOT NULL,
    assigned_by_user_id BIGINT       REFERENCES users(id),
    guessed_letters     VARCHAR(52)  NOT NULL DEFAULT '',
    wrong_guesses       INTEGER      NOT NULL DEFAULT 0,
    status              VARCHAR(20)  NOT NULL DEFAULT 'PLAYING',
    finished_at         TIMESTAMP,
    UNIQUE(session_id, user_id)
);

CREATE INDEX idx_player_states_session ON player_game_states(session_id);
CREATE INDEX idx_player_states_user    ON player_game_states(user_id);

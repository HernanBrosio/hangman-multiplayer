CREATE TABLE solo_games (
    id             BIGSERIAL    PRIMARY KEY,
    user_id        BIGINT       NOT NULL REFERENCES users(id),
    word           VARCHAR(50)  NOT NULL,
    category       VARCHAR(50)  NOT NULL,
    guessed_letters VARCHAR(52) NOT NULL DEFAULT '',
    wrong_guesses  INT          NOT NULL DEFAULT 0,
    status         VARCHAR(20)  NOT NULL DEFAULT 'IN_PROGRESS',
    created_at     TIMESTAMP    NOT NULL DEFAULT NOW(),
    finished_at    TIMESTAMP
);

CREATE TABLE rooms (
    id            BIGSERIAL    PRIMARY KEY,
    code          VARCHAR(6)   UNIQUE NOT NULL,
    host_user_id  BIGINT       NOT NULL REFERENCES users(id),
    guest_user_id BIGINT       REFERENCES users(id),
    mode          VARCHAR(20)  NOT NULL DEFAULT 'BANK',
    status        VARCHAR(20)  NOT NULL DEFAULT 'WAITING',
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rooms_code   ON rooms(code);
CREATE INDEX idx_rooms_status ON rooms(status);

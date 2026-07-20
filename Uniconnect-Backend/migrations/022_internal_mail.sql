-- In-app internal mail (not external SMTP).

CREATE TABLE IF NOT EXISTS internal_messages (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    recipient_user_id   UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    subject             TEXT NOT NULL,
    body                TEXT NOT NULL DEFAULT '',
    read_at             TIMESTAMPTZ,
    sender_starred      BOOLEAN NOT NULL DEFAULT FALSE,
    recipient_starred   BOOLEAN NOT NULL DEFAULT FALSE,
    sender_deleted_at   TIMESTAMPTZ,
    recipient_deleted_at TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT internal_messages_no_self CHECK (sender_user_id <> recipient_user_id)
);

CREATE INDEX IF NOT EXISTS internal_messages_recipient_idx
    ON internal_messages (recipient_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS internal_messages_sender_idx
    ON internal_messages (sender_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS internal_messages_unread_idx
    ON internal_messages (recipient_user_id)
    WHERE read_at IS NULL AND recipient_deleted_at IS NULL;

CREATE TABLE courses (
    id          UUID         PRIMARY KEY,
    owner_id    UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name        VARCHAR(200) NOT NULL,
    institution VARCHAR(120),
    link        VARCHAR(500),
    color       VARCHAR(7)   NOT NULL,
    status      VARCHAR(16)  NOT NULL,
    target_date DATE,
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL,
    CONSTRAINT ck_courses_status CHECK (status IN ('QUEUED', 'ACTIVE', 'PAUSED', 'COMPLETED')),
    CONSTRAINT ck_courses_color CHECK (color ~ '^#[0-9A-F]{6}$')
);

-- Every query is "this user's courses", often filtered by status.
CREATE INDEX ix_courses_owner_status ON courses (owner_id, status);

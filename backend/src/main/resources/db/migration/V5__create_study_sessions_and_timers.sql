-- RF06 / RF07: one row per study session, whether timed or entered by hand.
CREATE TABLE study_sessions (
    id                  UUID        PRIMARY KEY,
    user_id             UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id           UUID        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    lesson_id           UUID        REFERENCES lessons (id) ON DELETE SET NULL,
    started_at          TIMESTAMPTZ NOT NULL,
    ended_at            TIMESTAMPTZ NOT NULL,
    -- Study time only: pauses (and, later, pomodoro breaks) are not counted (RN11).
    duration_seconds    INTEGER     NOT NULL,
    source              VARCHAR(16) NOT NULL,
    pomodoros_completed INTEGER     NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL,
    updated_at          TIMESTAMPTZ NOT NULL,
    CONSTRAINT ck_study_sessions_source CHECK (source IN ('TIMER', 'POMODORO', 'MANUAL')),
    -- RN03: sessions shorter than one minute are never saved.
    CONSTRAINT ck_study_sessions_duration CHECK (duration_seconds >= 60),
    CONSTRAINT ck_study_sessions_period CHECK (ended_at >= started_at),
    CONSTRAINT ck_study_sessions_pomodoros CHECK (pomodoros_completed >= 0)
);

-- History and weekly totals are always "this user's sessions in a period".
CREATE INDEX ix_study_sessions_user_started ON study_sessions (user_id, started_at DESC);
CREATE INDEX ix_study_sessions_course ON study_sessions (course_id);

-- RF05: the running timer lives on the server, so it survives a closed tab or a locked phone.
-- The user id is the key, so there is at most one timer per user (RN02).
CREATE TABLE active_timers (
    user_id           UUID        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    course_id         UUID        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    lesson_id         UUID        REFERENCES lessons (id) ON DELETE SET NULL,
    started_at        TIMESTAMPTZ NOT NULL,
    paused_at         TIMESTAMPTZ,
    paused_seconds    BIGINT      NOT NULL DEFAULT 0,
    -- Study seconds at the last "still studying?" answer (RN04).
    confirmed_seconds BIGINT      NOT NULL DEFAULT 0
);

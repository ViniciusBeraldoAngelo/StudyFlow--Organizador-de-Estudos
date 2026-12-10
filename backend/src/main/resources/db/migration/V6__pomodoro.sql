-- RF17: the timer can run in Pomodoro mode. Free-mode timers leave the pomodoro columns empty.
ALTER TABLE active_timers
    ADD COLUMN mode                  VARCHAR(16) NOT NULL DEFAULT 'FREE',
    ADD COLUMN phase                 VARCHAR(16),
    ADD COLUMN phase_started_at      TIMESTAMPTZ,
    ADD COLUMN phase_paused_seconds  BIGINT      NOT NULL DEFAULT 0,
    -- Pomodoros finished so far (RN12: an interrupted one does not count).
    ADD COLUMN completed_pomodoros   INTEGER     NOT NULL DEFAULT 0,
    -- Focus seconds of the phases before the current one (RN11: breaks never count).
    ADD COLUMN banked_focus_seconds  BIGINT      NOT NULL DEFAULT 0,
    -- The lengths are copied at the start, so changing the settings does not disturb a running timer.
    ADD COLUMN focus_seconds         INTEGER,
    ADD COLUMN short_break_seconds   INTEGER,
    ADD COLUMN long_break_seconds    INTEGER,
    ADD COLUMN auto_start            BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT ck_active_timers_mode CHECK (mode IN ('FREE', 'POMODORO')),
    ADD CONSTRAINT ck_active_timers_phase CHECK (phase IS NULL OR phase IN ('FOCUS', 'SHORT_BREAK', 'LONG_BREAK'));

-- Per-user study preferences. No row means the defaults below.
CREATE TABLE study_settings (
    user_id               UUID        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    focus_minutes         INTEGER     NOT NULL DEFAULT 25,
    short_break_minutes   INTEGER     NOT NULL DEFAULT 5,
    long_break_minutes    INTEGER     NOT NULL DEFAULT 15,
    auto_start_next_phase BOOLEAN     NOT NULL DEFAULT FALSE,
    -- HU07: the app remembers the last mode used.
    last_mode             VARCHAR(16) NOT NULL DEFAULT 'FREE',
    CONSTRAINT ck_study_settings_mode CHECK (last_mode IN ('FREE', 'POMODORO'))
);

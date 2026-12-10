CREATE TABLE lessons (
    id           UUID         PRIMARY KEY,
    course_id    UUID         NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    title        VARCHAR(300) NOT NULL,
    position     INTEGER      NOT NULL CHECK (position > 0),
    completed_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ  NOT NULL
);

-- Lessons are always read per course, in order.
CREATE INDEX ix_lessons_course_position ON lessons (course_id, position);

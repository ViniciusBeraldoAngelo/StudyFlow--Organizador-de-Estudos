-- RN06: the minimum study per day for it to count towards the streak (configurable, default 15 min).
ALTER TABLE study_settings
    ADD COLUMN streak_min_minutes INTEGER NOT NULL DEFAULT 15;

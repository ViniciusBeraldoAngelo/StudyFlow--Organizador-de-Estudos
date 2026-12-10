-- RF08: an optional note about a lesson ("what I thought or learned"), editable later.
ALTER TABLE lessons
    ADD COLUMN note            VARCHAR(2000),
    ADD COLUMN note_updated_at TIMESTAMPTZ;

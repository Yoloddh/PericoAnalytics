CREATE TABLE comparisons (
  code TEXT PRIMARY KEY NOT NULL,
  first_id TEXT NOT NULL,
  second_id TEXT NOT NULL,
  window_size INTEGER NOT NULL,
  UNIQUE(first_id, second_id, window_size)
);

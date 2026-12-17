CREATE TABLE database_examples (
  id INTEGER PRIMARY KEY,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;

INSERT INTO database_examples (message) VALUES
  ('first example row'),
  ('another row from sqlite');

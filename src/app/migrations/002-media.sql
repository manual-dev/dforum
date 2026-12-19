CREATE TABLE media (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL DEFAULT 0,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  original_hash TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (owner_id, original_hash)
) STRICT;

CREATE TABLE media_variants (
  id INTEGER PRIMARY KEY,
  media_id INTEGER NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  hash TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  format TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL
) STRICT;

CREATE INDEX idx_media_owner_id ON media(owner_id);
CREATE INDEX idx_media_variants_media_id ON media_variants(media_id);

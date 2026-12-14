-- Snapshot the users who already had an AlbaSpace account on 2026-12-14.
-- The initial population is executed once against the production D1 database.
CREATE TABLE IF NOT EXISTS albamen_book_access (
  user_id INTEGER PRIMARY KEY,
  granted_at INTEGER NOT NULL,
  grant_source TEXT NOT NULL DEFAULT 'manual',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Deliberately do not add a registration trigger: accounts created after this
-- snapshot remain denied until explicitly granted access.
INSERT OR IGNORE INTO albamen_book_access (user_id, granted_at, grant_source)
SELECT id, unixepoch(), 'initial_snapshot_2026-12-14'
FROM users;

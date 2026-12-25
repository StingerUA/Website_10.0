-- One access system for paid model pages, games, apps and book versions.
-- Add-only and safe to re-run. What can be locked is listed in access-catalog.js;
-- the tables hold only the administrator's decisions.

-- Administrator's switch: open (everybody) / login (signed-in) / grant (only accounts below).
CREATE TABLE IF NOT EXISTS access_items (
  code TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK(mode IN ('open','login','grant')),
  updated_by INTEGER,
  updated_at INTEGER NOT NULL
);

-- Who has what.
CREATE TABLE IF NOT EXISTS access_grants (
  user_id INTEGER NOT NULL,
  item_code TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'gift' CHECK(source IN ('sale','gift','earlier')),
  note TEXT NOT NULL DEFAULT '',
  granted_by INTEGER,
  granted_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, item_code),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_access_grants_item ON access_grants(item_code);

-- Orders sent from the cart to WhatsApp.
CREATE TABLE IF NOT EXISTS access_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  items_json TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','done','declined')),
  created_at INTEGER NOT NULL,
  handled_by INTEGER,
  handled_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON access_requests(status, id);
CREATE INDEX IF NOT EXISTS idx_access_requests_user ON access_requests(user_id, id);

-- Accounts that could already read the book keep every version of it.
INSERT OR IGNORE INTO access_grants (user_id, item_code, source, note, granted_at)
SELECT b.user_id, c.code, 'earlier', '', b.granted_at
FROM albamen_book_access b
JOIN users u ON u.id = b.user_id
CROSS JOIN (SELECT 'book-tr' AS code UNION ALL SELECT 'book-en' UNION ALL SELECT 'book-ru') c;

-- Models bought through the old purchases table.
INSERT OR IGNORE INTO access_grants (user_id, item_code, source, note, granted_at)
SELECT p.user_id, CASE WHEN pr.slug LIKE 'atlas-%' THEN pr.slug ELSE 'atlas-' || pr.slug END, 'sale', '', unixepoch()
FROM purchases p
JOIN users u ON u.id = p.user_id
JOIN products pr ON pr.id = p.product_id AND pr.type = 'single';

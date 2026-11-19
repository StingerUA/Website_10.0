-- Model-scoped, short-lived links for native AR viewers.
-- Tokens authorize one purchased model only and expire automatically.
CREATE TABLE IF NOT EXISTS ar_model_handoffs (
  token TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ar_model_handoffs_expiry
  ON ar_model_handoffs(expires_at);

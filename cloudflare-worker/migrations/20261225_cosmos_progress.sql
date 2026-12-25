-- Прогресс игры ALBAMEN Cosmos. Worker создаёт таблицу сам при первом обращении; файл — для справки и новых баз.
CREATE TABLE IF NOT EXISTS cosmos_progress (
  user_id TEXT PRIMARY KEY,
  state_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

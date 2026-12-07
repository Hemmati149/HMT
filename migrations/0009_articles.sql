CREATE TABLE IF NOT EXISTS articles (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL CHECK(kind IN ('article','legacy')), title TEXT NOT NULL, tag TEXT, body TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, updated_by TEXT);
CREATE INDEX IF NOT EXISTS idx_articles_kind ON articles(kind,active);

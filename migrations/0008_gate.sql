CREATE TABLE IF NOT EXISTS gate_challenges (nonce TEXT PRIMARY KEY, difficulty INTEGER NOT NULL, ip_hash TEXT, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS idx_gate_ch_ip ON gate_challenges(ip_hash,created_at);
CREATE TABLE IF NOT EXISTS gate_sessions (token_hash TEXT PRIMARY KEY, ip_hash TEXT, created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_gate_exp ON gate_sessions(expires_at);

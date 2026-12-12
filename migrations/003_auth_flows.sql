ALTER TABLE sessions ADD COLUMN purpose text NOT NULL DEFAULT 'web'
  CHECK (purpose IN ('web', 'mcp'));
CREATE TABLE oauth_attempts (
  state_hash text PRIMARY KEY,
  browser_hash text NOT NULL,
  verifier text NOT NULL,
  linked_session text,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes'
);

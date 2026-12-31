-- Proposed PostgreSQL schema for Koala Properties private customer lead storage
-- (Non-destructive proposal: do not execute against production until approved)

CREATE TABLE IF NOT EXISTS leads (
  id              TEXT PRIMARY KEY,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lead_type       VARCHAR(60) NOT NULL DEFAULT 'Inquiry',
  subject         VARCHAR(200) NOT NULL DEFAULT '',
  residence       VARCHAR(160) NOT NULL DEFAULT '',
  location        VARCHAR(200) NOT NULL DEFAULT '',
  guide_price     VARCHAR(60)  NOT NULL DEFAULT '',
  name            VARCHAR(120) NOT NULL,
  phone           VARCHAR(30)  NOT NULL,
  email           VARCHAR(160) NOT NULL DEFAULT '',
  locality        VARCHAR(100) NOT NULL DEFAULT '',
  budget          VARCHAR(80)  NOT NULL DEFAULT '',
  property_type   VARCHAR(60)  NOT NULL DEFAULT '',
  bhk_and_area    VARCHAR(120) NOT NULL DEFAULT '',
  expected_price  VARCHAR(80)  NOT NULL DEFAULT '',
  message         TEXT         NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_type ON leads (lead_type);

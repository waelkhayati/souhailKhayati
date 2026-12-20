CREATE TABLE IF NOT EXISTS admin_credentials (
  id integer PRIMARY KEY CHECK (id = 1),
  username text NOT NULL,
  password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_settings (
  id integer PRIMARY KEY CHECK (id = 1),
  session_secret text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS working_days (
  id integer PRIMARY KEY CHECK (id = 1),
  days jsonb NOT NULL DEFAULT '[{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]}]'::jsonb
);

CREATE TABLE IF NOT EXISTS business_contact (
  id integer PRIMARY KEY CHECK (id = 1),
  address text NOT NULL DEFAULT 'Marktplatz 4, 1. Stock, 8071 Hausmannstätten, Austria',
  phone text NOT NULL DEFAULT '+43 664 1441636',
  additional_phone text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE business_contact ADD COLUMN IF NOT EXISTS additional_phone text;

INSERT INTO business_contact (id, address, phone)
VALUES (1, 'Marktplatz 4, 1. Stock, 8071 Hausmannstätten, Austria', '+43 664 1441636')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE working_days
  ALTER COLUMN days SET DEFAULT '[{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]}]'::jsonb;

CREATE TABLE IF NOT EXISTS calendar_events (
  date date PRIMARY KEY,
  message text NOT NULL CHECK (length(trim(message)) > 0),
  created_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_conversations (
  id text PRIMARY KEY,
  access_token_hash text NOT NULL UNIQUE,
  locale text NOT NULL CHECK (locale IN ('de-AT', 'en-US', 'fr-FR', 'it-IT', 'ar_001')),
  privacy_notice_version text NOT NULL,
  consented_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_conversations_status_last_message_idx
  ON chat_conversations (status, last_message_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
  id bigserial PRIMARY KEY,
  conversation_id text NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('visitor', 'team')),
  client_message_id text,
  message text NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS chat_messages_idempotency_idx
  ON chat_messages (conversation_id, sender, client_message_id)
  WHERE client_message_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS chat_messages_conversation_created_idx
  ON chat_messages (conversation_id, id);

CREATE TABLE IF NOT EXISTS chat_rate_limits (
  scope_key text NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL CHECK (request_count > 0),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (scope_key, window_start)
);

CREATE INDEX IF NOT EXISTS chat_rate_limits_expiry_idx
  ON chat_rate_limits (expires_at);

INSERT INTO working_days (id, days)
VALUES (1, '[{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]}]'::jsonb)
ON CONFLICT (id) DO NOTHING;
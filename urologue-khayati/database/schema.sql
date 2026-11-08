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

INSERT INTO working_days (id, days)
VALUES (1, '[{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]},{"isOpen":true,"intervals":[{"opensAt":"16:00","closesAt":"20:00"}]},{"isOpen":false,"intervals":[]}]'::jsonb)
ON CONFLICT (id) DO NOTHING;
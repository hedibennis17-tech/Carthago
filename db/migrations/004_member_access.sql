-- 004: member sign-in by invitation. Additive: the environment administrator keeps
-- signing in as before; members get a password only through a one-time invitation.
CREATE TABLE IF NOT EXISTS carthago.member_credentials (
  email text PRIMARY KEY CHECK (email = lower(email) AND position('@' in email) > 1),
  password_salt text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS carthago.member_invites (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  email text NOT NULL CHECK (email = lower(email) AND position('@' in email) > 1),
  project_id text NOT NULL REFERENCES carthago.projects(id) ON DELETE CASCADE,
  created_by text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS member_invites_email_idx ON carthago.member_invites(email);

CREATE INDEX IF NOT EXISTS project_members_email_idx ON carthago.project_members(email) WHERE active;

INSERT INTO carthago.schema_migrations(version) VALUES ('004_member_access') ON CONFLICT DO NOTHING;

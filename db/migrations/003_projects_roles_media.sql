BEGIN;

-- Phase 1 foundation: several film/series projects in one studio.
-- Additive only: nothing is dropped, every existing row is attached to CARTHAGO ONE.

CREATE TABLE IF NOT EXISTS carthago.projects (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
  kind text NOT NULL DEFAULT 'series' CHECK (kind IN ('series','film','documentary','other')),
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO carthago.projects (id, name, kind, description)
VALUES ('carthago-one', 'CARTHAGO ONE', 'series', 'Trilogie des guerres puniques')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE carthago.production_records
  ADD COLUMN IF NOT EXISTS project_id text NOT NULL DEFAULT 'carthago-one';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_records_project_fk') THEN
    ALTER TABLE carthago.production_records
      ADD CONSTRAINT production_records_project_fk FOREIGN KEY (project_id) REFERENCES carthago.projects(id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS production_records_project_module_idx
  ON carthago.production_records(project_id, module_id, series_scope);

ALTER TABLE carthago.admin_audit_log
  ADD COLUMN IF NOT EXISTS project_id text NOT NULL DEFAULT 'carthago-one';
CREATE INDEX IF NOT EXISTS admin_audit_log_project_time_idx
  ON carthago.admin_audit_log(project_id, occurred_at DESC);

-- People and roles per project. Login still uses the environment administrator
-- (role owner on every project) until member sign-in is built.
CREATE TABLE IF NOT EXISTS carthago.project_members (
  project_id text NOT NULL REFERENCES carthago.projects(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(email) AND position('@' in email) > 1),
  role text NOT NULL CHECK (role IN ('owner','admin','editor','department','viewer')),
  departments text[] NOT NULL DEFAULT '{}',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, email)
);

-- Every image, video, audio file or document with its provenance and licence.
CREATE TABLE IF NOT EXISTS carthago.media_assets (
  id text PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 200),
  project_id text NOT NULL REFERENCES carthago.projects(id),
  record_id text REFERENCES carthago.production_records(id) ON DELETE SET NULL,
  module_id text,
  kind text NOT NULL CHECK (kind IN ('image','video','audio','document','other')),
  url text NOT NULL CHECK (url ~ '^https://'),
  origin text NOT NULL CHECK (origin IN ('upload','ai-generated','external-reference','colab-output','flow-handoff')),
  model text,
  prompt text,
  seed text,
  license text NOT NULL DEFAULT 'à vérifier',
  source_url text,
  ai_previsualization boolean NOT NULL DEFAULT false,
  provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origin NOT IN ('ai-generated','flow-handoff') OR ai_previsualization)
);
CREATE INDEX IF NOT EXISTS media_assets_project_record_idx ON carthago.media_assets(project_id, record_id);

INSERT INTO carthago.schema_migrations(version) VALUES ('003_projects_roles_media') ON CONFLICT DO NOTHING;
COMMIT;

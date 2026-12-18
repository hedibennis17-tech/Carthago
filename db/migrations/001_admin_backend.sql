BEGIN;

CREATE SCHEMA IF NOT EXISTS carthago;

CREATE TABLE IF NOT EXISTS carthago.schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS carthago.production_records (
  id text PRIMARY KEY,
  module_id text NOT NULL CHECK (module_id IN (
    'series','episodes','scenes','characters','casting','units','costumes','props','equipment','ships','sets','locations','crew','schedule','budget','research','safety','documents','script_studio'
  )),
  series_scope text NOT NULL DEFAULT 'shared',
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text NOT NULL
);
CREATE INDEX IF NOT EXISTS production_records_module_scope_idx ON carthago.production_records(module_id, series_scope);
CREATE INDEX IF NOT EXISTS production_records_updated_idx ON carthago.production_records(updated_at DESC);
CREATE INDEX IF NOT EXISTS production_records_payload_gin_idx ON carthago.production_records USING gin(payload);

CREATE TABLE IF NOT EXISTS carthago.production_relations (
  id bigserial PRIMARY KEY,
  source_record_id text NOT NULL REFERENCES carthago.production_records(id) ON DELETE CASCADE,
  target_record_id text REFERENCES carthago.production_records(id) ON DELETE SET NULL,
  target_module_id text NOT NULL CHECK (target_module_id IN (
    'series','episodes','scenes','characters','casting','units','costumes','props','equipment','ships','sets','locations','crew','schedule','budget','research','safety','documents'
  )),
  relation_type text NOT NULL,
  legacy_label text,
  validation_status text NOT NULL DEFAULT 'candidate' CHECK (validation_status IN ('candidate','confirmed','rejected')),
  provenance text NOT NULL DEFAULT 'manual',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_record_id, target_record_id, relation_type, legacy_label)
);
CREATE INDEX IF NOT EXISTS production_relations_source_idx ON carthago.production_relations(source_record_id);
CREATE INDEX IF NOT EXISTS production_relations_target_idx ON carthago.production_relations(target_record_id);

CREATE TABLE IF NOT EXISTS carthago.admin_audit_log (
  id bigserial PRIMARY KEY,
  actor_email text NOT NULL,
  action text NOT NULL CHECK (action IN ('create','update','delete','import')),
  module_id text NOT NULL,
  record_id text,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  summary jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS admin_audit_log_time_idx ON carthago.admin_audit_log(occurred_at DESC);

INSERT INTO carthago.schema_migrations(version) VALUES ('001_admin_backend') ON CONFLICT DO NOTHING;
COMMIT;

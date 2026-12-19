BEGIN;

-- Upgrade an existing 001 installation; safe when 001 already includes this module.
ALTER TABLE carthago.production_records
  DROP CONSTRAINT IF EXISTS production_records_module_id_check;
ALTER TABLE carthago.production_records
  ADD CONSTRAINT production_records_module_id_check CHECK (module_id IN (
    'series','episodes','scenes','characters','casting','units','costumes','props','equipment','ships','sets','locations','crew','schedule','budget','research','safety','documents','script_studio'
  ));

-- One private Script Studio document per existing episode record.
CREATE UNIQUE INDEX IF NOT EXISTS production_script_episode_unique_idx
  ON carthago.production_records ((payload->>'episodeId'))
  WHERE module_id = 'script_studio';

INSERT INTO carthago.schema_migrations(version)
VALUES ('002_script_studio')
ON CONFLICT DO NOTHING;

COMMIT;

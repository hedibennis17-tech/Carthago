-- 005: AI generations started from the storyboard (image, video, music). Additive.
CREATE TABLE IF NOT EXISTS carthago.generation_jobs (
  id text PRIMARY KEY CHECK (id ~ '^gen-[0-9a-f-]{36}$'),
  project_id text NOT NULL REFERENCES carthago.projects(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('image','video','music')),
  episode_id text NOT NULL,
  shot_id text,
  scene_number integer CHECK (scene_number IS NULL OR scene_number BETWEEN 1 AND 9999),
  model text NOT NULL,
  prompt text NOT NULL,
  options jsonb NOT NULL DEFAULT '{}'::jsonb,
  interaction_id text,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','saving','ready','failed')),
  error text,
  media_id text REFERENCES carthago.media_assets(id) ON DELETE SET NULL,
  result_url text,
  cost_estimate_usd numeric(10,4),
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS generation_jobs_episode_idx ON carthago.generation_jobs(project_id, episode_id, created_at DESC);
CREATE INDEX IF NOT EXISTS generation_jobs_open_idx ON carthago.generation_jobs(status) WHERE status IN ('queued','running','saving');

INSERT INTO carthago.schema_migrations(version) VALUES ('005_generation_jobs') ON CONFLICT DO NOTHING;

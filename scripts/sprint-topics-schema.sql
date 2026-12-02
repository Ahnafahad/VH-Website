CREATE TABLE IF NOT EXISTS sprint_topic_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic INTEGER NOT NULL,
  mode TEXT NOT NULL,
  total_correct INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  total_time_ms INTEGER NOT NULL,
  answers TEXT NOT NULL,
  submitted_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_sprint_topic_attempts_mode_topic ON sprint_topic_attempts (mode, topic);
CREATE INDEX IF NOT EXISTS idx_sprint_topic_attempts_user ON sprint_topic_attempts (user_id);

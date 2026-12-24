-- PARALLAX Initial PostgreSQL Schema (Neon-compatible)
-- Supports Quizloom portable JSON v1 snapshots, sessions, participants,
-- submitted answers, and finalized scores.

CREATE TABLE IF NOT EXISTS quiz_snapshots (
  id UUID PRIMARY KEY,
  quiz_id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version = 1),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  points_per_correct_answer INTEGER NOT NULL CHECK (points_per_correct_answer > 0),
  definition JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_sessions (
  id UUID PRIMARY KEY,
  room_code CHAR(6) NOT NULL CHECK (room_code ~ '^[0-9]{6}$'),
  quiz_snapshot_id UUID NOT NULL REFERENCES quiz_snapshots(id) ON DELETE RESTRICT,
  host_token_hash TEXT NOT NULL,
  phase TEXT NOT NULL CHECK (phase IN ('lobby', 'question', 'reveal', 'finished')),
  current_question_index INTEGER NOT NULL DEFAULT -1 CHECK (current_question_index >= -1),
  question_started_at TIMESTAMPTZ,
  question_ends_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  max_participants INTEGER NOT NULL DEFAULT 50 CHECK (max_participants > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guarantee unique 6-digit room codes among active (non-finished) sessions.
CREATE UNIQUE INDEX IF NOT EXISTS idx_quiz_sessions_active_room_code
  ON quiz_sessions (room_code)
  WHERE phase <> 'finished';

CREATE INDEX IF NOT EXISTS idx_quiz_sessions_phase
  ON quiz_sessions (phase);

CREATE TABLE IF NOT EXISTS session_participants (
  id UUID PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  character_id TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  total_correct_response_time_ms INTEGER NOT NULL DEFAULT 0 CHECK (total_correct_response_time_ms >= 0),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, token_hash)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_session_participants_unique_name
  ON session_participants (session_id, LOWER(display_name));

CREATE INDEX IF NOT EXISTS idx_session_participants_session_id
  ON session_participants (session_id);

CREATE TABLE IF NOT EXISTS submitted_answers (
  id UUID PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES session_participants(id) ON DELETE CASCADE,
  question_index INTEGER NOT NULL CHECK (question_index >= 0),
  selected_option INTEGER NOT NULL CHECK (selected_option BETWEEN 0 AND 3),
  is_correct BOOLEAN NOT NULL,
  points_awarded INTEGER NOT NULL CHECK (points_awarded >= 0),
  response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Enforce exactly one accepted answer per participant per question.
  UNIQUE (session_id, participant_id, question_index)
);

CREATE INDEX IF NOT EXISTS idx_submitted_answers_session_question
  ON submitted_answers (session_id, question_index);

CREATE TABLE IF NOT EXISTS final_scores (
  session_id UUID NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES session_participants(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL CHECK (rank > 0),
  display_name TEXT NOT NULL,
  character_id TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0),
  total_correct_response_time_ms INTEGER NOT NULL CHECK (total_correct_response_time_ms >= 0),
  finalized_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (session_id, participant_id)
);

CREATE INDEX IF NOT EXISTS idx_final_scores_session_rank
  ON final_scores (session_id, rank);

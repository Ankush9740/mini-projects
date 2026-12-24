import type pg from 'pg';
import { generateId } from '../services/crypto.js';
import { validateQuizDefinition } from '../services/quizLoader.js';
import type {
  LeaderboardEntry,
  ParticipantRecord,
  RoomPhase,
  SessionRecord,
  SubmittedAnswerRecord,
} from '../types/session.js';
import { getDatabasePool } from './client.js';

export interface SessionRepository {
  readonly enabled: boolean;
  createSession(session: SessionRecord): Promise<void>;
  updateSessionState(session: SessionRecord): Promise<void>;
  addParticipant(sessionId: string, participant: ParticipantRecord): Promise<void>;
  updateParticipantLastSeen(participantId: string, lastSeenAt: number): Promise<void>;
  recordAnswer(sessionId: string, participantId: string, answer: SubmittedAnswerRecord): Promise<void>;
  commitQuestionScores(participants: ParticipantRecord[]): Promise<void>;
  finalizeSession(session: SessionRecord, leaderboard: LeaderboardEntry[]): Promise<void>;
  loadActiveSessions(): Promise<SessionRecord[]>;
}

export class NoopSessionRepository implements SessionRepository {
  public readonly enabled = false;
  public async createSession(): Promise<void> {}
  public async updateSessionState(): Promise<void> {}
  public async addParticipant(): Promise<void> {}
  public async updateParticipantLastSeen(): Promise<void> {}
  public async recordAnswer(): Promise<void> {}
  public async commitQuestionScores(): Promise<void> {}
  public async finalizeSession(): Promise<void> {}
  public async loadActiveSessions(): Promise<SessionRecord[]> {
    return [];
  }
}

interface ActiveSessionRow {
  session_id: string;
  room_code: string;
  quiz_snapshot_id: string;
  quiz_id: string;
  definition: unknown;
  host_token_hash: string;
  phase: RoomPhase;
  current_question_index: number;
  question_started_at: Date | null;
  question_ends_at: Date | null;
  started_at: Date | null;
  finished_at: Date | null;
  max_participants: number;
  created_at: Date;
  updated_at: Date;
}

interface ParticipantRow {
  id: string;
  session_id: string;
  token_hash: string;
  display_name: string;
  character_id: string;
  score: number;
  correct_count: number;
  total_correct_response_time_ms: number;
  joined_at: Date;
  last_seen_at: Date;
}

interface AnswerRow {
  session_id: string;
  participant_id: string;
  question_index: number;
  selected_option: number;
  is_correct: boolean;
  points_awarded: number;
  response_time_ms: number;
  submitted_at: Date;
}

export class PostgresSessionRepository implements SessionRepository {
  public readonly enabled = true;
  private readonly pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async createSession(session: SessionRecord): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `
          INSERT INTO quiz_snapshots (
            id, quiz_id, version, title, description, points_per_correct_answer, definition, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
        `,
        [
          session.quizSnapshotId,
          session.quizId,
          session.quiz.version,
          session.quiz.title,
          session.quiz.description,
          session.quiz.pointsPerCorrectAnswer,
          JSON.stringify(session.quiz),
          new Date(session.createdAt),
        ],
      );

      await client.query(
        `
          INSERT INTO quiz_sessions (
            id, room_code, quiz_snapshot_id, host_token_hash, phase,
            current_question_index, question_started_at, question_ends_at,
            started_at, finished_at, max_participants, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        `,
        [
          session.id,
          session.roomCode,
          session.quizSnapshotId,
          session.hostTokenHash,
          session.phase,
          session.currentQuestionIndex,
          session.questionStartedAt ? new Date(session.questionStartedAt) : null,
          session.questionEndsAt ? new Date(session.questionEndsAt) : null,
          session.startedAt ? new Date(session.startedAt) : null,
          session.finishedAt ? new Date(session.finishedAt) : null,
          session.maxParticipants,
          new Date(session.createdAt),
          new Date(session.updatedAt),
        ],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async updateSessionState(session: SessionRecord): Promise<void> {
    await this.pool.query(
      `
        UPDATE quiz_sessions
        SET phase = $2,
            current_question_index = $3,
            question_started_at = $4,
            question_ends_at = $5,
            started_at = $6,
            finished_at = $7,
            updated_at = $8
        WHERE id = $1
      `,
      [
        session.id,
        session.phase,
        session.currentQuestionIndex,
        session.questionStartedAt ? new Date(session.questionStartedAt) : null,
        session.questionEndsAt ? new Date(session.questionEndsAt) : null,
        session.startedAt ? new Date(session.startedAt) : null,
        session.finishedAt ? new Date(session.finishedAt) : null,
        new Date(session.updatedAt),
      ],
    );
  }

  public async addParticipant(sessionId: string, participant: ParticipantRecord): Promise<void> {
    await this.pool.query(
      `
        INSERT INTO session_participants (
          id, session_id, token_hash, display_name, character_id,
          score, correct_count, total_correct_response_time_ms, joined_at, last_seen_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `,
      [
        participant.id,
        sessionId,
        participant.tokenHash,
        participant.displayName,
        participant.characterId,
        participant.score,
        participant.correctCount,
        participant.totalCorrectResponseTimeMs,
        new Date(participant.joinedAt),
        new Date(participant.lastSeenAt),
      ],
    );
  }

  public async updateParticipantLastSeen(participantId: string, lastSeenAt: number): Promise<void> {
    await this.pool.query(
      `UPDATE session_participants SET last_seen_at = $2 WHERE id = $1`,
      [participantId, new Date(lastSeenAt)],
    );
  }

  public async recordAnswer(
    sessionId: string,
    participantId: string,
    answer: SubmittedAnswerRecord,
  ): Promise<void> {
    await this.pool.query(
      `
        INSERT INTO submitted_answers (
          id, session_id, participant_id, question_index, selected_option,
          is_correct, points_awarded, response_time_ms, submitted_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        generateId(),
        sessionId,
        participantId,
        answer.questionIndex,
        answer.selectedOption,
        answer.isCorrect,
        answer.pointsAwarded,
        answer.responseTimeMs,
        new Date(answer.submittedAt),
      ],
    );
  }

  public async commitQuestionScores(participants: ParticipantRecord[]): Promise<void> {
    if (participants.length === 0) {
      return;
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      for (const participant of participants) {
        await client.query(
          `
            UPDATE session_participants
            SET score = $2,
                correct_count = $3,
                total_correct_response_time_ms = $4
            WHERE id = $1
          `,
          [
            participant.id,
            participant.score,
            participant.correctCount,
            participant.totalCorrectResponseTimeMs,
          ],
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async finalizeSession(session: SessionRecord, leaderboard: LeaderboardEntry[]): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `
          UPDATE quiz_sessions
          SET phase = 'finished',
              question_started_at = $2,
              question_ends_at = $3,
              finished_at = $4,
              updated_at = $5
          WHERE id = $1
        `,
        [
          session.id,
          session.questionStartedAt ? new Date(session.questionStartedAt) : null,
          session.questionEndsAt ? new Date(session.questionEndsAt) : null,
          session.finishedAt ? new Date(session.finishedAt) : new Date(),
          new Date(session.updatedAt),
        ],
      );

      for (const entry of leaderboard) {
        await client.query(
          `
            INSERT INTO final_scores (
              session_id, participant_id, rank, display_name, character_id,
              score, correct_count, total_correct_response_time_ms, finalized_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (session_id, participant_id) DO UPDATE SET
              rank = EXCLUDED.rank,
              score = EXCLUDED.score,
              correct_count = EXCLUDED.correct_count,
              total_correct_response_time_ms = EXCLUDED.total_correct_response_time_ms,
              finalized_at = EXCLUDED.finalized_at
          `,
          [
            session.id,
            entry.participantId,
            entry.rank,
            entry.displayName,
            entry.characterId,
            entry.score,
            entry.correctCount,
            entry.totalCorrectResponseTimeMs,
            session.finishedAt ? new Date(session.finishedAt) : new Date(),
          ],
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async loadActiveSessions(): Promise<SessionRecord[]> {
    const sessionsResult = await this.pool.query<ActiveSessionRow>(
      `
        SELECT
          s.id AS session_id,
          s.room_code,
          s.quiz_snapshot_id,
          sn.quiz_id,
          sn.definition,
          s.host_token_hash,
          s.phase,
          s.current_question_index,
          s.question_started_at,
          s.question_ends_at,
          s.started_at,
          s.finished_at,
          s.max_participants,
          s.created_at,
          s.updated_at
        FROM quiz_sessions s
        INNER JOIN quiz_snapshots sn ON sn.id = s.quiz_snapshot_id
        WHERE s.phase <> 'finished'
        ORDER BY s.created_at ASC
      `,
    );

    if (sessionsResult.rows.length === 0) {
      return [];
    }

    const sessionIds = sessionsResult.rows.map((row) => row.session_id);
    const participantsResult = await this.pool.query<ParticipantRow>(
      `
        SELECT
          id, session_id, token_hash, display_name, character_id,
          score, correct_count, total_correct_response_time_ms, joined_at, last_seen_at
        FROM session_participants
        WHERE session_id = ANY($1::uuid[])
        ORDER BY joined_at ASC
      `,
      [sessionIds],
    );

    const answersResult = await this.pool.query<AnswerRow>(
      `
        SELECT
          session_id, participant_id, question_index, selected_option,
          is_correct, points_awarded, response_time_ms, submitted_at
        FROM submitted_answers
        WHERE session_id = ANY($1::uuid[])
      `,
      [sessionIds],
    );

    const sessionMap = new Map<string, SessionRecord>();

    for (const row of sessionsResult.rows) {
      const quiz = validateQuizDefinition(row.definition);
      const revealedQuestions = new Set<number>();
      for (let i = 0; i < row.current_question_index; i += 1) {
        revealedQuestions.add(i);
      }
      if (row.phase === 'reveal' && row.current_question_index >= 0) {
        revealedQuestions.add(row.current_question_index);
      }

      sessionMap.set(row.session_id, {
        id: row.session_id,
        roomCode: row.room_code.trim(),
        quizId: row.quiz_id,
        quizSnapshotId: row.quiz_snapshot_id,
        quiz,
        hostTokenHash: row.host_token_hash,
        hostConnected: false,
        phase: row.phase,
        currentQuestionIndex: row.current_question_index,
        questionStartedAt: row.question_started_at ? row.question_started_at.getTime() : null,
        questionEndsAt: row.question_ends_at ? row.question_ends_at.getTime() : null,
        startedAt: row.started_at ? row.started_at.getTime() : null,
        finishedAt: row.finished_at ? row.finished_at.getTime() : null,
        maxParticipants: row.max_participants,
        createdAt: row.created_at.getTime(),
        updatedAt: row.updated_at.getTime(),
        revealedQuestions,
        participants: new Map(),
        participantsByTokenHash: new Map(),
      });
    }

    for (const row of participantsResult.rows) {
      const session = sessionMap.get(row.session_id);
      if (!session) {
        continue;
      }
      const participant: ParticipantRecord = {
        id: row.id,
        tokenHash: row.token_hash,
        displayName: row.display_name,
        characterId: row.character_id,
        connected: false,
        score: row.score,
        correctCount: row.correct_count,
        totalCorrectResponseTimeMs: row.total_correct_response_time_ms,
        joinedAt: row.joined_at.getTime(),
        lastSeenAt: row.last_seen_at.getTime(),
        answers: new Map(),
      };
      session.participants.set(participant.id, participant);
      session.participantsByTokenHash.set(participant.tokenHash, participant.id);
    }

    for (const row of answersResult.rows) {
      const session = sessionMap.get(row.session_id);
      const participant = session?.participants.get(row.participant_id);
      if (!participant) {
        continue;
      }
      participant.answers.set(row.question_index, {
        questionIndex: row.question_index,
        selectedOption: row.selected_option,
        isCorrect: row.is_correct,
        pointsAwarded: row.points_awarded,
        responseTimeMs: row.response_time_ms,
        submittedAt: row.submitted_at.getTime(),
      });
    }

    return Array.from(sessionMap.values());
  }
}

export function createSessionRepository(): SessionRepository {
  const pool = getDatabasePool();
  if (!pool) {
    return new NoopSessionRepository();
  }
  return new PostgresSessionRepository(pool);
}

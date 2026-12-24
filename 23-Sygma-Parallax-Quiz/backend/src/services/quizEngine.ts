import type { QuizLoader } from './quizLoader.js';
import type { SessionRepository } from '../database/sessionRepository.js';
import {
  generateId,
  generateRoomCode,
  generateSessionToken,
  hashToken,
  safeTokenHashEquals,
} from './crypto.js';
import { AppError } from './errors.js';
import type { PublicQuizQuestion } from '../types/quiz.js';
import type {
  AnswerRevealSummary,
  FinalResultsView,
  LeaderboardEntry,
  ParticipantQuestionResult,
  ParticipantRecord,
  PublicParticipantView,
  QuizQuestionResultBreakdown,
  SessionRecord,
  SessionStateView,
  SubmittedAnswerRecord,
} from '../types/session.js';

export const DEFAULT_MAX_PARTICIPANTS = 50;
export const DEFAULT_TIMER_SYNC_INTERVAL_MS = 1000;

export type EngineEvent =
  | {
      type: 'participant:joined';
      roomCode: string;
      participant: PublicParticipantView;
      participantCount: number;
    }
  | {
      type: 'participant:connected';
      roomCode: string;
      participantId: string;
      participants: PublicParticipantView[];
    }
  | {
      type: 'participant:disconnected';
      roomCode: string;
      participantId: string;
      participants: PublicParticipantView[];
    }
  | {
      type: 'quiz:started';
      roomCode: string;
      startedAt: number;
      totalQuestions: number;
    }
  | {
      type: 'question:changed';
      roomCode: string;
      questionIndex: number;
      totalQuestions: number;
      question: PublicQuizQuestion;
      serverTime: number;
      startedAt: number;
      endsAt: number;
      timeLimit: number;
    }
  | {
      type: 'timer:sync';
      roomCode: string;
      questionIndex: number;
      serverTime: number;
      endsAt: number;
      remainingMs: number;
    }
  | {
      type: 'answer:progress';
      roomCode: string;
      questionIndex: number;
      participantId: string;
      answeredCount: number;
      totalParticipants: number;
    }
  | {
      type: 'answer:reveal';
      roomCode: string;
      summary: AnswerRevealSummary;
      participantResults: Map<string, ParticipantQuestionResult>;
    }
  | {
      type: 'leaderboard:update';
      roomCode: string;
      questionIndex: number;
      entries: LeaderboardEntry[];
    }
  | {
      type: 'quiz:finished';
      roomCode: string;
      finishedAt: number;
      leaderboard: LeaderboardEntry[];
      results: FinalResultsView;
    };

export interface QuizEngineOptions {
  quizLoader: QuizLoader;
  repository: SessionRepository;
  maxParticipants?: number;
  timerSyncIntervalMs?: number;
  now?: () => number;
  onPersistenceError?: (error: unknown, operation: string) => void;
}

interface RoomTimers {
  expirationTimer?: NodeJS.Timeout;
  syncInterval?: NodeJS.Timeout;
}

export class QuizEngine {
  private readonly quizLoader: QuizLoader;
  private readonly repository: SessionRepository;
  private readonly maxParticipants: number;
  private readonly timerSyncIntervalMs: number;
  private readonly now: () => number;
  private readonly onPersistenceError: (error: unknown, operation: string) => void;

  private readonly sessions = new Map<string, SessionRecord>();
  private readonly timers = new Map<string, RoomTimers>();
  private readonly listeners = new Set<(event: EngineEvent) => void>();

  constructor(options: QuizEngineOptions) {
    this.quizLoader = options.quizLoader;
    this.repository = options.repository;
    this.maxParticipants = options.maxParticipants ?? DEFAULT_MAX_PARTICIPANTS;
    this.timerSyncIntervalMs = options.timerSyncIntervalMs ?? DEFAULT_TIMER_SYNC_INTERVAL_MS;
    this.now = options.now ?? (() => Date.now());
    this.onPersistenceError =
      options.onPersistenceError ??
      ((error, operation) => {
        console.error(`[QuizEngine] Persistence error during "${operation}":`, error);
      });
  }

  public onEvent(listener: (event: EngineEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public destroy(): void {
    for (const roomCode of this.timers.keys()) {
      this.clearTimers(roomCode);
    }
    this.listeners.clear();
  }

  public async recoverActiveSessions(): Promise<number> {
    if (!this.repository.enabled) {
      return 0;
    }

    const activeSessions = await this.repository.loadActiveSessions();
    for (const session of activeSessions) {
      this.sessions.set(session.roomCode, session);
      if (session.phase === 'question' && session.questionEndsAt !== null) {
        if (this.now() >= session.questionEndsAt) {
          this.revealQuestionInternal(session);
        } else {
          this.scheduleQuestionTimers(session);
        }
      }
    }
    return activeSessions.length;
  }

  public async createRoom(quizId: string): Promise<{
    roomCode: string;
    sessionId: string;
    hostToken: string;
    state: SessionStateView;
  }> {
    const quiz = await this.quizLoader.loadQuiz(quizId);
    const now = this.now();
    const roomCode = generateRoomCode(new Set(this.sessions.keys()));
    const hostToken = generateSessionToken();

    const session: SessionRecord = {
      id: generateId(),
      roomCode,
      quizId,
      quizSnapshotId: generateId(),
      quiz,
      hostTokenHash: hashToken(hostToken),
      hostConnected: false,
      phase: 'lobby',
      currentQuestionIndex: -1,
      questionStartedAt: null,
      questionEndsAt: null,
      startedAt: null,
      finishedAt: null,
      maxParticipants: this.maxParticipants,
      createdAt: now,
      updatedAt: now,
      revealedQuestions: new Set(),
      participants: new Map(),
      participantsByTokenHash: new Map(),
    };

    this.sessions.set(roomCode, session);
    await this.persist('createSession', () => this.repository.createSession(session));

    return {
      roomCode,
      sessionId: session.id,
      hostToken,
      state: this.buildSessionState(session, 'host'),
    };
  }

  public joinRoom(
    roomCode: string,
    input: { displayName: string; characterId: string },
  ): {
    roomCode: string;
    participantId: string;
    participantToken: string;
    participant: PublicParticipantView;
    state: SessionStateView;
  } {
    const session = this.requireSession(roomCode);

    if (session.phase !== 'lobby') {
      throw new AppError(409, 'ROOM_ALREADY_STARTED', 'Cannot join a room after the quiz has started');
    }

    if (session.participants.size >= session.maxParticipants) {
      throw new AppError(409, 'ROOM_FULL', `Room has reached the maximum of ${session.maxParticipants} participants`);
    }

    const normalizedName = input.displayName.toLowerCase();
    for (const existing of session.participants.values()) {
      if (existing.displayName.toLowerCase() === normalizedName) {
        throw new AppError(409, 'DUPLICATE_DISPLAY_NAME', 'That display name is already taken in this room');
      }
    }

    const now = this.now();
    const participantToken = generateSessionToken();
    const tokenHash = hashToken(participantToken);
    const participant: ParticipantRecord = {
      id: generateId(),
      tokenHash,
      displayName: input.displayName,
      characterId: input.characterId,
      connected: false,
      score: 0,
      correctCount: 0,
      totalCorrectResponseTimeMs: 0,
      joinedAt: now,
      lastSeenAt: now,
      answers: new Map(),
    };

    session.participants.set(participant.id, participant);
    session.participantsByTokenHash.set(tokenHash, participant.id);
    session.updatedAt = now;

    this.persistBackground('addParticipant', () => this.repository.addParticipant(session.id, participant));

    const publicParticipant = this.toPublicParticipant(session, participant);
    this.emit({
      type: 'participant:joined',
      roomCode: session.roomCode,
      participant: publicParticipant,
      participantCount: session.participants.size,
    });

    return {
      roomCode: session.roomCode,
      participantId: participant.id,
      participantToken,
      participant: publicParticipant,
      state: this.buildSessionState(session, 'participant', participant),
    };
  }

  public verifyHostToken(roomCode: string, hostToken: string | undefined): SessionRecord {
    const session = this.requireSession(roomCode);
    if (!hostToken || !safeTokenHashEquals(session.hostTokenHash, hashToken(hostToken))) {
      throw new AppError(403, 'INVALID_HOST_TOKEN', 'Invalid host control token');
    }
    return session;
  }

  public verifyParticipantToken(
    roomCode: string,
    participantToken: string | undefined,
  ): { session: SessionRecord; participant: ParticipantRecord } {
    const session = this.requireSession(roomCode);
    if (!participantToken) {
      throw new AppError(403, 'INVALID_PARTICIPANT_TOKEN', 'Participant token is required');
    }
    const participantId = session.participantsByTokenHash.get(hashToken(participantToken));
    if (!participantId) {
      throw new AppError(403, 'INVALID_PARTICIPANT_TOKEN', 'Invalid participant session token');
    }
    const participant = session.participants.get(participantId);
    if (!participant) {
      throw new AppError(403, 'INVALID_PARTICIPANT_TOKEN', 'Invalid participant session token');
    }
    return { session, participant };
  }

  public setHostConnected(roomCode: string, connected: boolean): void {
    const session = this.sessions.get(roomCode);
    if (!session) {
      return;
    }
    session.hostConnected = connected;
  }

  public setParticipantConnected(roomCode: string, participantId: string, connected: boolean): void {
    const session = this.sessions.get(roomCode);
    const participant = session?.participants.get(participantId);
    if (!session || !participant) {
      return;
    }

    const now = this.now();
    const changed = participant.connected !== connected;
    participant.connected = connected;
    participant.lastSeenAt = now;

    if (connected) {
      this.persistBackground('updateParticipantLastSeen', () =>
        this.repository.updateParticipantLastSeen(participant.id, now),
      );
    }

    if (changed) {
      const participants = this.getPublicParticipants(session);
      if (connected) {
        this.emit({
          type: 'participant:connected',
          roomCode: session.roomCode,
          participantId: participant.id,
          participants,
        });
      } else {
        this.emit({
          type: 'participant:disconnected',
          roomCode: session.roomCode,
          participantId: participant.id,
          participants,
        });
      }
    }
  }

  public startQuiz(roomCode: string, hostToken: string | undefined): SessionStateView {
    const session = this.verifyHostToken(roomCode, hostToken);
    if (session.phase !== 'lobby') {
      throw new AppError(409, 'INVALID_PHASE', `Cannot start quiz while room is in "${session.phase}" phase`);
    }

    const now = this.now();
    session.startedAt = now;
    session.updatedAt = now;

    this.emit({
      type: 'quiz:started',
      roomCode: session.roomCode,
      startedAt: now,
      totalQuestions: session.quiz.questions.length,
    });

    this.activateQuestion(session, 0, now);
    return this.buildSessionState(session, 'host');
  }

  public revealCurrentQuestion(roomCode: string, hostToken: string | undefined): AnswerRevealSummary {
    const session = this.verifyHostToken(roomCode, hostToken);
    if (session.phase !== 'question') {
      throw new AppError(409, 'INVALID_PHASE', `Cannot reveal answer while room is in "${session.phase}" phase`);
    }

    return this.revealQuestionInternal(session);
  }

  public nextQuestion(roomCode: string, hostToken: string | undefined): SessionStateView {
    const session = this.verifyHostToken(roomCode, hostToken);
    if (session.phase !== 'reveal') {
      throw new AppError(
        409,
        'INVALID_PHASE',
        `Cannot advance to next question while room is in "${session.phase}" phase`,
      );
    }

    const nextIndex = session.currentQuestionIndex + 1;
    if (nextIndex >= session.quiz.questions.length) {
      this.finishSessionInternal(session);
    } else {
      this.activateQuestion(session, nextIndex, this.now());
    }

    return this.buildSessionState(session, 'host');
  }

  public finishQuiz(roomCode: string, hostToken: string | undefined): FinalResultsView {
    const session = this.verifyHostToken(roomCode, hostToken);
    if (session.phase === 'finished') {
      throw new AppError(409, 'ALREADY_FINISHED', 'Quiz session has already finished');
    }

    return this.finishSessionInternal(session);
  }

  public submitAnswer(
    roomCode: string,
    participantToken: string | undefined,
    input: { questionIndex: number; selectedOption: number },
  ): {
    roomCode: string;
    questionIndex: number;
    selectedOption: number;
    accepted: true;
    submittedAt: number;
    responseTimeMs: number;
  } {
    const { session, participant } = this.verifyParticipantToken(roomCode, participantToken);

    if (session.phase !== 'question') {
      throw new AppError(409, 'QUESTION_NOT_ACTIVE', 'No active question is accepting answers right now');
    }

    if (input.questionIndex !== session.currentQuestionIndex) {
      throw new AppError(409, 'QUESTION_MISMATCH', 'Submitted answer does not match the active question');
    }

    const now = this.now();
    if (session.questionEndsAt !== null && now > session.questionEndsAt) {
      this.revealQuestionInternal(session);
      throw new AppError(409, 'TIME_EXPIRED', 'Time limit for this question has expired');
    }

    if (participant.answers.has(input.questionIndex)) {
      throw new AppError(409, 'ALREADY_ANSWERED', 'You have already submitted an answer for this question');
    }

    const question = session.quiz.questions[input.questionIndex];
    if (!question || session.questionStartedAt === null) {
      throw new AppError(500, 'INTERNAL_STATE_ERROR', 'Active question state is invalid');
    }

    const isCorrect = input.selectedOption === question.correctAnswer;
    const pointsAwarded = isCorrect ? session.quiz.pointsPerCorrectAnswer : 0;
    const responseTimeMs = Math.max(0, Math.round(now - session.questionStartedAt));

    const record: SubmittedAnswerRecord = {
      questionIndex: input.questionIndex,
      selectedOption: input.selectedOption,
      isCorrect,
      pointsAwarded,
      responseTimeMs,
      submittedAt: now,
    };

    // Store answer without updating public participant.score until reveal phase
    // so clients cannot infer correctness before the question closes.
    participant.answers.set(input.questionIndex, record);
    participant.lastSeenAt = now;
    session.updatedAt = now;

    this.persistBackground('recordAnswer', () =>
      this.repository.recordAnswer(session.id, participant.id, record),
    );

    const answeredCount = this.countAnswered(session, input.questionIndex);
    this.emit({
      type: 'answer:progress',
      roomCode: session.roomCode,
      questionIndex: input.questionIndex,
      participantId: participant.id,
      answeredCount,
      totalParticipants: session.participants.size,
    });

    // Return acknowledgement ONLY — never leak isCorrect or pointsAwarded here.
    return {
      roomCode: session.roomCode,
      questionIndex: input.questionIndex,
      selectedOption: input.selectedOption,
      accepted: true,
      submittedAt: now,
      responseTimeMs,
    };
  }

  public getSessionState(
    roomCode: string,
    auth?: { hostToken?: string; participantToken?: string },
  ): SessionStateView {
    const session = this.requireSession(roomCode);

    if (auth?.hostToken) {
      if (!safeTokenHashEquals(session.hostTokenHash, hashToken(auth.hostToken))) {
        throw new AppError(403, 'INVALID_HOST_TOKEN', 'Invalid host control token');
      }
      return this.buildSessionState(session, 'host');
    }

    if (auth?.participantToken) {
      const participantId = session.participantsByTokenHash.get(hashToken(auth.participantToken));
      const participant = participantId ? session.participants.get(participantId) : undefined;
      if (!participant) {
        throw new AppError(403, 'INVALID_PARTICIPANT_TOKEN', 'Invalid participant session token');
      }
      return this.buildSessionState(session, 'participant', participant);
    }

    return this.buildSessionState(session, 'viewer');
  }

  public getLeaderboard(roomCode: string): LeaderboardEntry[] {
    const session = this.requireSession(roomCode);
    return this.buildLeaderboard(session);
  }

  public getFinalResults(roomCode: string): FinalResultsView {
    const session = this.requireSession(roomCode);
    if (session.phase !== 'finished') {
      throw new AppError(409, 'QUIZ_NOT_FINISHED', 'Final results are only available after the quiz has finished');
    }
    return this.buildFinalResults(session);
  }

  public hasSession(roomCode: string): boolean {
    return this.sessions.has(roomCode);
  }

  public getActiveRoomCount(): number {
    let count = 0;
    for (const session of this.sessions.values()) {
      if (session.phase !== 'finished') {
        count += 1;
      }
    }
    return count;
  }

  private requireSession(roomCode: string): SessionRecord {
    const session = this.sessions.get(roomCode);
    if (!session) {
      throw new AppError(404, 'ROOM_NOT_FOUND', `Room "${roomCode}" was not found`);
    }
    return session;
  }

  private activateQuestion(session: SessionRecord, questionIndex: number, now: number): void {
    const question = session.quiz.questions[questionIndex];
    if (!question) {
      throw new AppError(500, 'INVALID_QUESTION_INDEX', 'Question index is out of bounds');
    }

    this.clearTimers(session.roomCode);

    const endsAt = now + question.timeLimit * 1000;
    session.phase = 'question';
    session.currentQuestionIndex = questionIndex;
    session.questionStartedAt = now;
    session.questionEndsAt = endsAt;
    session.updatedAt = now;

    this.persistBackground('updateSessionState', () => this.repository.updateSessionState(session));

    const publicQuestion: PublicQuizQuestion = {
      index: questionIndex,
      question: question.question,
      options: question.options,
      timeLimit: question.timeLimit,
    };

    this.emit({
      type: 'question:changed',
      roomCode: session.roomCode,
      questionIndex,
      totalQuestions: session.quiz.questions.length,
      question: publicQuestion,
      serverTime: now,
      startedAt: now,
      endsAt,
      timeLimit: question.timeLimit,
    });

    this.scheduleQuestionTimers(session);
  }

  private scheduleQuestionTimers(session: SessionRecord): void {
    this.clearTimers(session.roomCode);
    if (session.phase !== 'question' || session.questionEndsAt === null) {
      return;
    }

    const questionIndex = session.currentQuestionIndex;
    const endsAt = session.questionEndsAt;
    const remaining = Math.max(0, endsAt - this.now());

    const roomTimers: RoomTimers = {};

    roomTimers.expirationTimer = setTimeout(() => {
      if (session.phase === 'question' && session.currentQuestionIndex === questionIndex) {
        this.revealQuestionInternal(session);
      }
    }, remaining);

    if (this.timerSyncIntervalMs > 0) {
      roomTimers.syncInterval = setInterval(() => {
        if (session.phase !== 'question' || session.currentQuestionIndex !== questionIndex) {
          this.clearTimers(session.roomCode);
          return;
        }
        const serverTime = this.now();
        this.emit({
          type: 'timer:sync',
          roomCode: session.roomCode,
          questionIndex,
          serverTime,
          endsAt,
          remainingMs: Math.max(0, endsAt - serverTime),
        });
      }, this.timerSyncIntervalMs);
    }

    this.timers.set(session.roomCode, roomTimers);
  }

  private clearTimers(roomCode: string): void {
    const roomTimers = this.timers.get(roomCode);
    if (!roomTimers) {
      return;
    }
    if (roomTimers.expirationTimer) {
      clearTimeout(roomTimers.expirationTimer);
    }
    if (roomTimers.syncInterval) {
      clearInterval(roomTimers.syncInterval);
    }
    this.timers.delete(roomCode);
  }

  private commitQuestionScores(session: SessionRecord, questionIndex: number): ParticipantRecord[] {
    if (session.revealedQuestions.has(questionIndex)) {
      return [];
    }

    session.revealedQuestions.add(questionIndex);
    const updatedParticipants: ParticipantRecord[] = [];

    for (const participant of session.participants.values()) {
      const answer = participant.answers.get(questionIndex);
      if (answer && answer.isCorrect) {
        participant.score += answer.pointsAwarded;
        participant.correctCount += 1;
        participant.totalCorrectResponseTimeMs += answer.responseTimeMs;
        updatedParticipants.push(participant);
      }
    }

    return updatedParticipants;
  }

  private revealQuestionInternal(session: SessionRecord): AnswerRevealSummary {
    this.clearTimers(session.roomCode);

    const questionIndex = session.currentQuestionIndex;
    const now = this.now();
    session.phase = 'reveal';
    session.questionEndsAt = session.questionEndsAt !== null ? Math.min(session.questionEndsAt, now) : now;
    session.updatedAt = now;

    const updatedParticipants = this.commitQuestionScores(session, questionIndex);
    const summary = this.buildRevealSummary(session, questionIndex);
    const participantResults = new Map<string, ParticipantQuestionResult>();

    for (const participant of session.participants.values()) {
      const answer = participant.answers.get(questionIndex);
      participantResults.set(participant.id, {
        questionIndex,
        selectedOption: answer ? answer.selectedOption : null,
        isCorrect: answer ? answer.isCorrect : false,
        pointsAwarded: answer ? answer.pointsAwarded : 0,
        responseTimeMs: answer ? answer.responseTimeMs : null,
      });
    }

    this.persistBackground('updateSessionState', () => this.repository.updateSessionState(session));
    if (updatedParticipants.length > 0) {
      this.persistBackground('commitQuestionScores', () =>
        this.repository.commitQuestionScores(updatedParticipants),
      );
    }

    const leaderboard = this.buildLeaderboard(session);

    this.emit({
      type: 'answer:reveal',
      roomCode: session.roomCode,
      summary,
      participantResults,
    });

    this.emit({
      type: 'leaderboard:update',
      roomCode: session.roomCode,
      questionIndex,
      entries: leaderboard,
    });

    return summary;
  }

  private finishSessionInternal(session: SessionRecord): FinalResultsView {
    this.clearTimers(session.roomCode);

    const updatedParticipants =
      session.phase === 'question' && session.currentQuestionIndex >= 0
        ? this.commitQuestionScores(session, session.currentQuestionIndex)
        : [];

    const now = this.now();
    session.phase = 'finished';
    session.finishedAt = now;
    session.updatedAt = now;

    const results = this.buildFinalResults(session);

    if (updatedParticipants.length > 0) {
      this.persistBackground('commitQuestionScores', () =>
        this.repository.commitQuestionScores(updatedParticipants),
      );
    }
    this.persistBackground('finalizeSession', () =>
      this.repository.finalizeSession(session, results.leaderboard),
    );

    this.emit({
      type: 'quiz:finished',
      roomCode: session.roomCode,
      finishedAt: now,
      leaderboard: results.leaderboard,
      results,
    });

    return results;
  }

  private buildRevealSummary(session: SessionRecord, questionIndex: number): AnswerRevealSummary {
    const question = session.quiz.questions[questionIndex];
    if (!question) {
      throw new AppError(500, 'INVALID_QUESTION_INDEX', 'Question index is out of bounds');
    }

    const answerCounts: [number, number, number, number] = [0, 0, 0, 0];
    let totalAnswered = 0;
    let correctSubmissions = 0;

    for (const participant of session.participants.values()) {
      const answer = participant.answers.get(questionIndex);
      if (!answer) {
        continue;
      }
      totalAnswered += 1;
      if (answer.selectedOption >= 0 && answer.selectedOption <= 3) {
        answerCounts[answer.selectedOption as 0 | 1 | 2 | 3] += 1;
      }
      if (answer.isCorrect) {
        correctSubmissions += 1;
      }
    }

    return {
      questionIndex,
      correctAnswer: question.correctAnswer,
      answerCounts,
      totalAnswered,
      totalParticipants: session.participants.size,
      correctSubmissions,
      pointsPerCorrectAnswer: session.quiz.pointsPerCorrectAnswer,
    };
  }

  private buildLeaderboard(session: SessionRecord): LeaderboardEntry[] {
    const sorted = Array.from(session.participants.values()).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      if (a.totalCorrectResponseTimeMs !== b.totalCorrectResponseTimeMs) {
        return a.totalCorrectResponseTimeMs - b.totalCorrectResponseTimeMs;
      }
      if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
      return a.displayName.localeCompare(b.displayName);
    });

    const entries: LeaderboardEntry[] = [];
    let previousRank = 1;

    for (let i = 0; i < sorted.length; i += 1) {
      const participant = sorted[i]!;
      const prev = i > 0 ? sorted[i - 1] : undefined;
      const isTie =
        prev !== undefined &&
        prev.score === participant.score &&
        prev.correctCount === participant.correctCount &&
        prev.totalCorrectResponseTimeMs === participant.totalCorrectResponseTimeMs;

      const rank = isTie ? previousRank : i + 1;
      previousRank = rank;

      entries.push({
        rank,
        participantId: participant.id,
        displayName: participant.displayName,
        characterId: participant.characterId,
        score: participant.score,
        correctCount: participant.correctCount,
        totalCorrectResponseTimeMs: participant.totalCorrectResponseTimeMs,
        connected: participant.connected,
      });
    }

    return entries;
  }

  private buildFinalResults(session: SessionRecord): FinalResultsView {
    const questions: QuizQuestionResultBreakdown[] = session.quiz.questions.map((question, index) => {
      const summary = this.buildRevealSummary(session, index);
      return {
        index,
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
        timeLimit: question.timeLimit,
        answerCounts: summary.answerCounts,
        totalAnswered: summary.totalAnswered,
        correctSubmissions: summary.correctSubmissions,
      };
    });

    return {
      roomCode: session.roomCode,
      quizTitle: session.quiz.title,
      pointsPerCorrectAnswer: session.quiz.pointsPerCorrectAnswer,
      totalQuestions: session.quiz.questions.length,
      totalParticipants: session.participants.size,
      startedAt: session.startedAt,
      finishedAt: session.finishedAt ?? this.now(),
      leaderboard: this.buildLeaderboard(session),
      questions,
    };
  }

  private countAnswered(session: SessionRecord, questionIndex: number): number {
    if (questionIndex < 0) {
      return 0;
    }
    let count = 0;
    for (const participant of session.participants.values()) {
      if (participant.answers.has(questionIndex)) {
        count += 1;
      }
    }
    return count;
  }

  private toPublicParticipant(session: SessionRecord, participant: ParticipantRecord): PublicParticipantView {
    return {
      id: participant.id,
      displayName: participant.displayName,
      characterId: participant.characterId,
      connected: participant.connected,
      score: participant.score,
      correctCount: participant.correctCount,
      answeredCurrentQuestion:
        session.currentQuestionIndex >= 0 && participant.answers.has(session.currentQuestionIndex),
      joinedAt: participant.joinedAt,
    };
  }

  private getPublicParticipants(session: SessionRecord): PublicParticipantView[] {
    return Array.from(session.participants.values())
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((participant) => this.toPublicParticipant(session, participant));
  }

  private buildSessionState(
    session: SessionRecord,
    role: 'viewer' | 'participant' | 'host',
    participant?: ParticipantRecord,
  ): SessionStateView {
    const activeQuestionIndex = session.currentQuestionIndex;
    const rawQuestion =
      activeQuestionIndex >= 0 ? session.quiz.questions[activeQuestionIndex] : undefined;

    // Never include correctAnswer on activeQuestion.
    const activeQuestion: PublicQuizQuestion | null =
      rawQuestion && (session.phase === 'question' || session.phase === 'reveal')
        ? {
            index: activeQuestionIndex,
            question: rawQuestion.question,
            options: rawQuestion.options,
            timeLimit: rawQuestion.timeLimit,
          }
        : null;

    // Only include revealedAnswer once the question is closed ('reveal' or 'finished').
    const revealedAnswer: AnswerRevealSummary | null =
      rawQuestion &&
      (session.phase === 'reveal' || session.phase === 'finished') &&
      session.revealedQuestions.has(activeQuestionIndex)
        ? this.buildRevealSummary(session, activeQuestionIndex)
        : null;

    const state: SessionStateView = {
      roomCode: session.roomCode,
      sessionId: session.id,
      phase: session.phase,
      quiz: {
        id: session.quizId,
        version: session.quiz.version,
        title: session.quiz.title,
        description: session.quiz.description,
        pointsPerCorrectAnswer: session.quiz.pointsPerCorrectAnswer,
        totalQuestions: session.quiz.questions.length,
      },
      currentQuestionIndex: activeQuestionIndex,
      serverTime: this.now(),
      questionStartedAt: session.questionStartedAt,
      questionEndsAt: session.questionEndsAt,
      startedAt: session.startedAt,
      finishedAt: session.finishedAt,
      hostConnected: session.hostConnected,
      maxParticipants: session.maxParticipants,
      participantCount: session.participants.size,
      answeredCount: this.countAnswered(session, activeQuestionIndex),
      participants: this.getPublicParticipants(session),
      activeQuestion,
      revealedAnswer,
      leaderboard: this.buildLeaderboard(session),
      role,
    };

    if (role === 'participant' && participant) {
      const currentAnswer =
        activeQuestionIndex >= 0 ? participant.answers.get(activeQuestionIndex) : undefined;
      const isCurrentRevealed =
        (session.phase === 'reveal' || session.phase === 'finished') &&
        activeQuestionIndex >= 0 &&
        session.revealedQuestions.has(activeQuestionIndex);

      state.self = {
        id: participant.id,
        displayName: participant.displayName,
        characterId: participant.characterId,
        score: participant.score,
        correctCount: participant.correctCount,
        answeredCurrentQuestion: Boolean(currentAnswer),
        currentSubmission: currentAnswer
          ? {
              questionIndex: currentAnswer.questionIndex,
              selectedOption: currentAnswer.selectedOption,
              submittedAt: currentAnswer.submittedAt,
              responseTimeMs: currentAnswer.responseTimeMs,
            }
          : null,
        revealedResult: isCurrentRevealed
          ? {
              questionIndex: activeQuestionIndex,
              selectedOption: currentAnswer ? currentAnswer.selectedOption : null,
              isCorrect: currentAnswer ? currentAnswer.isCorrect : false,
              pointsAwarded: currentAnswer ? currentAnswer.pointsAwarded : 0,
              responseTimeMs: currentAnswer ? currentAnswer.responseTimeMs : null,
            }
          : null,
      };
    }

    return state;
  }

  private emit(event: EngineEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private async persist(operation: string, task: () => Promise<void>): Promise<void> {
    if (!this.repository.enabled) {
      return;
    }
    try {
      await task();
    } catch (error) {
      this.onPersistenceError(error, operation);
    }
  }

  private persistBackground(operation: string, task: () => Promise<void>): void {
    if (!this.repository.enabled) {
      return;
    }
    void task().catch((error) => {
      this.onPersistenceError(error, operation);
    });
  }
}

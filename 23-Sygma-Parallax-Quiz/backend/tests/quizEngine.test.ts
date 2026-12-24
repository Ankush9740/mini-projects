import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { NoopSessionRepository, type SessionRepository } from '../src/database/sessionRepository.js';
import { AppError } from '../src/services/errors.js';
import { QuizEngine, type EngineEvent } from '../src/services/quizEngine.js';
import { QuizLoader } from '../src/services/quizLoader.js';
import type { SessionRecord } from '../src/types/session.js';
import { hashToken } from '../src/services/crypto.js';

const testQuiz = {
  version: 1 as const,
  title: 'Engine Logic Test',
  description: 'Testing lifecycle, scoring, and timers',
  pointsPerCorrectAnswer: 250,
  questions: [
    {
      question: 'First question?',
      options: ['A0', 'A1', 'A2', 'A3'] as [string, string, string, string],
      correctAnswer: 2,
      timeLimit: 5,
    },
    {
      question: 'Second question?',
      options: ['B0', 'B1', 'B2', 'B3'] as [string, string, string, string],
      correctAnswer: 1,
      timeLimit: 10,
    },
  ],
};

describe('QuizEngine core logic', () => {
  let tempDir: string;
  let quizLoader: QuizLoader;
  let currentTime: number;
  let engine: QuizEngine;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'parallax-engine-test-'));
    await fs.writeFile(path.join(tempDir, 'engine-quiz.json'), JSON.stringify(testQuiz));
    quizLoader = new QuizLoader(tempDir);
    currentTime = 1_700_000_000_000;
    engine = new QuizEngine({
      quizLoader,
      repository: new NoopSessionRepository(),
      timerSyncIntervalMs: 0,
      now: () => currentTime,
    });
  });

  afterEach(async () => {
    engine.destroy();
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('creates unique 6-digit room codes and enforces host token', async () => {
    const room1 = await engine.createRoom('engine-quiz');
    const room2 = await engine.createRoom('engine-quiz');

    assert.match(room1.roomCode, /^\d{6}$/);
    assert.match(room2.roomCode, /^\d{6}$/);
    assert.notEqual(room1.roomCode, room2.roomCode);
    assert.ok(room1.hostToken.length >= 20);

    assert.throws(() => engine.startQuiz(room1.roomCode, 'wrong-token'), (err: unknown) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, 'INVALID_HOST_TOKEN');
      return true;
    });
  });

  it('supports up to 50 participants, rejects 51st and duplicate names', async () => {
    const room = await engine.createRoom('engine-quiz');

    for (let i = 1; i <= 50; i += 1) {
      const joined = engine.joinRoom(room.roomCode, {
        displayName: `Player ${i}`,
        characterId: `char_${(i % 5) + 1}`,
      });
      assert.ok(joined.participantToken.length >= 20);
    }

    assert.throws(
      () => engine.joinRoom(room.roomCode, { displayName: 'Player 51', characterId: 'char_1' }),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.code, 'ROOM_FULL');
        return true;
      },
    );

    const smallRoom = await engine.createRoom('engine-quiz');
    engine.joinRoom(smallRoom.roomCode, { displayName: 'Alice', characterId: 'cat' });
    assert.throws(
      () => engine.joinRoom(smallRoom.roomCode, { displayName: 'alice', characterId: 'dog' }),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.code, 'DUPLICATE_DISPLAY_NAME');
        return true;
      },
    );
  });

  it('prevents answer leakage, duplicate submissions, and updates scores only on reveal', async () => {
    const room = await engine.createRoom('engine-quiz');
    const alice = engine.joinRoom(room.roomCode, { displayName: 'Alice', characterId: 'fox' });
    const bob = engine.joinRoom(room.roomCode, { displayName: 'Bob', characterId: 'owl' });

    const startedState = engine.startQuiz(room.roomCode, room.hostToken);
    assert.equal(startedState.phase, 'question');
    assert.equal(startedState.currentQuestionIndex, 0);
    assert.equal('correctAnswer' in (startedState.activeQuestion ?? {}), false);
    assert.equal(startedState.revealedAnswer, null);

    // Alice answers correctly quickly (1s)
    currentTime += 1000;
    const aliceAck = engine.submitAnswer(room.roomCode, alice.participantToken, {
      questionIndex: 0,
      selectedOption: 2,
    });
    assert.equal(aliceAck.accepted, true);
    assert.equal(aliceAck.responseTimeMs, 1000);
    assert.equal('isCorrect' in aliceAck, false);
    assert.equal('pointsAwarded' in aliceAck, false);

    // Duplicate answer rejected
    assert.throws(
      () =>
        engine.submitAnswer(room.roomCode, alice.participantToken, {
          questionIndex: 0,
          selectedOption: 0,
        }),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.code, 'ALREADY_ANSWERED');
        return true;
      },
    );

    // Wrong question index rejected
    assert.throws(
      () =>
        engine.submitAnswer(room.roomCode, bob.participantToken, {
          questionIndex: 1,
          selectedOption: 1,
        }),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.code, 'QUESTION_MISMATCH');
        return true;
      },
    );

    // Bob answers correctly slower (2.5s)
    currentTime += 1500;
    engine.submitAnswer(room.roomCode, bob.participantToken, {
      questionIndex: 0,
      selectedOption: 2,
    });

    // Scores must NOT leak before reveal
    const midState = engine.getSessionState(room.roomCode, {
      participantToken: alice.participantToken,
    });
    assert.equal(midState.self?.score, 0);
    assert.equal(midState.self?.revealedResult, null);
    assert.equal(midState.leaderboard[0]!.score, 0);

    // Reveal commits scores and breaks ties by faster response time
    const reveal = engine.revealCurrentQuestion(room.roomCode, room.hostToken);
    assert.equal(reveal.correctAnswer, 2);
    assert.deepEqual(reveal.answerCounts, [0, 0, 2, 0]);
    assert.equal(reveal.correctSubmissions, 2);

    const leaderboard = engine.getLeaderboard(room.roomCode);
    assert.equal(leaderboard[0]!.displayName, 'Alice');
    assert.equal(leaderboard[0]!.score, 250);
    assert.equal(leaderboard[0]!.rank, 1);
    assert.equal(leaderboard[1]!.displayName, 'Bob');
    assert.equal(leaderboard[1]!.score, 250);
    assert.equal(leaderboard[1]!.rank, 2);

    // Cannot get final results yet
    assert.throws(() => engine.getFinalResults(room.roomCode), (err: unknown) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.code, 'QUIZ_NOT_FINISHED');
      return true;
    });

    // Progress to Q2: only Bob answers correctly
    const q2State = engine.nextQuestion(room.roomCode, room.hostToken);
    assert.equal(q2State.phase, 'question');
    assert.equal(q2State.currentQuestionIndex, 1);

    currentTime += 500;
    engine.submitAnswer(room.roomCode, alice.participantToken, {
      questionIndex: 1,
      selectedOption: 0,
    });
    engine.submitAnswer(room.roomCode, bob.participantToken, {
      questionIndex: 1,
      selectedOption: 1,
    });

    engine.revealCurrentQuestion(room.roomCode, room.hostToken);

    // Next after last question finishes the quiz
    const finishedState = engine.nextQuestion(room.roomCode, room.hostToken);
    assert.equal(finishedState.phase, 'finished');

    const results = engine.getFinalResults(room.roomCode);
    assert.equal(results.totalQuestions, 2);
    assert.equal(results.leaderboard[0]!.displayName, 'Bob');
    assert.equal(results.leaderboard[0]!.score, 500);
    assert.equal(results.leaderboard[1]!.displayName, 'Alice');
    assert.equal(results.leaderboard[1]!.score, 250);
    assert.equal(results.questions[1]!.correctAnswer, 1);
  });

  it('rejects submissions after question timeLimit expires and transitions to reveal', async () => {
    const room = await engine.createRoom('engine-quiz');
    const alice = engine.joinRoom(room.roomCode, { displayName: 'Alice', characterId: 'fox' });
    const events: EngineEvent[] = [];
    engine.onEvent((event) => events.push(event));

    engine.startQuiz(room.roomCode, room.hostToken);

    // Advance clock past 5-second limit
    currentTime += 5001;

    assert.throws(
      () =>
        engine.submitAnswer(room.roomCode, alice.participantToken, {
          questionIndex: 0,
          selectedOption: 2,
        }),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.code, 'TIME_EXPIRED');
        return true;
      },
    );

    const state = engine.getSessionState(room.roomCode);
    assert.equal(state.phase, 'reveal');
    assert.ok(events.some((event) => event.type === 'answer:reveal'));
  });

  it('recovers overdue active sessions from repository on startup', async () => {
    const overdueSession: SessionRecord = {
      id: '00000000-0000-4000-8000-000000000001',
      roomCode: '123456',
      quizId: 'engine-quiz',
      quizSnapshotId: '00000000-0000-4000-8000-000000000002',
      quiz: testQuiz,
      hostTokenHash: hashToken('host-secret'),
      hostConnected: false,
      phase: 'question',
      currentQuestionIndex: 0,
      questionStartedAt: currentTime - 10_000,
      questionEndsAt: currentTime - 5_000,
      startedAt: currentTime - 10_000,
      finishedAt: null,
      maxParticipants: 50,
      createdAt: currentTime - 20_000,
      updatedAt: currentTime - 10_000,
      revealedQuestions: new Set(),
      participants: new Map(),
      participantsByTokenHash: new Map(),
    };

    const mockRepo: SessionRepository = {
      enabled: true,
      createSession: async () => {},
      updateSessionState: async () => {},
      addParticipant: async () => {},
      updateParticipantLastSeen: async () => {},
      recordAnswer: async () => {},
      commitQuestionScores: async () => {},
      finalizeSession: async () => {},
      loadActiveSessions: async () => [overdueSession],
    };

    const recoveringEngine = new QuizEngine({
      quizLoader,
      repository: mockRepo,
      timerSyncIntervalMs: 0,
      now: () => currentTime,
    });

    try {
      const count = await recoveringEngine.recoverActiveSessions();
      assert.equal(count, 1);
      const state = recoveringEngine.getSessionState('123456');
      assert.equal(state.phase, 'reveal');
      assert.equal(state.revealedAnswer?.correctAnswer, 2);
    } finally {
      recoveringEngine.destroy();
    }
  });
});

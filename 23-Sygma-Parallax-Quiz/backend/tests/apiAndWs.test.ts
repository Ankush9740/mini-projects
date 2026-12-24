import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { buildApp, type BuiltApp } from '../src/app.js';
import { NoopSessionRepository } from '../src/database/sessionRepository.js';
import { QuizLoader } from '../src/services/quizLoader.js';

interface WsEnvelope {
  type: string;
  payload: Record<string, unknown>;
}

function createWsCollector(url: string) {
  const ws = new WebSocket(url);
  const queue: WsEnvelope[] = [];
  const waiters: Array<{
    predicate: (msg: WsEnvelope) => boolean;
    resolve: (msg: WsEnvelope) => void;
    reject: (err: Error) => void;
    timer: NodeJS.Timeout;
  }> = [];

  const openPromise = new Promise<void>((resolve, reject) => {
    ws.addEventListener('open', () => resolve(), { once: true });
    ws.addEventListener('error', () => reject(new Error('WebSocket failed to open')), { once: true });
  });

  ws.addEventListener('message', (event) => {
    const parsed = JSON.parse(String(event.data)) as WsEnvelope;
    for (let i = 0; i < waiters.length; i += 1) {
      const waiter = waiters[i]!;
      if (waiter.predicate(parsed)) {
        clearTimeout(waiter.timer);
        waiters.splice(i, 1);
        waiter.resolve(parsed);
        return;
      }
    }
    queue.push(parsed);
  });

  return {
    ws,
    ready: openPromise,
    send(message: unknown) {
      ws.send(JSON.stringify(message));
    },
    sendRaw(raw: string) {
      ws.send(raw);
    },
    waitFor(type: string, timeoutMs = 3000): Promise<WsEnvelope> {
      const queuedIndex = queue.findIndex((msg) => msg.type === type);
      if (queuedIndex !== -1) {
        const [found] = queue.splice(queuedIndex, 1);
        return Promise.resolve(found!);
      }
      return new Promise<WsEnvelope>((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error(`Timed out waiting for WebSocket event "${type}"`));
        }, timeoutMs);
        waiters.push({
          predicate: (msg) => msg.type === type,
          resolve,
          reject,
          timer,
        });
      });
    },
    close(): Promise<void> {
      if (ws.readyState === WebSocket.CLOSED) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        ws.addEventListener('close', () => resolve(), { once: true });
        ws.close();
      });
    },
  };
}

const sampleQuiz = {
  version: 1 as const,
  title: 'REST and WS Quiz',
  description: 'Integration test quiz',
  pointsPerCorrectAnswer: 100,
  questions: [
    {
      question: 'Which protocol is full-duplex?',
      options: ['HTTP/1.0', 'WebSocket', 'SMTP', 'DNS'] as [string, string, string, string],
      correctAnswer: 1,
      timeLimit: 10,
    },
  ],
};

describe('REST API and WebSocket integration', () => {
  let tempDir: string;
  let built: BuiltApp;
  let baseUrl: string;
  let wsUrl: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'parallax-api-test-'));
    await fs.writeFile(path.join(tempDir, 'net-quiz.json'), JSON.stringify(sampleQuiz));

    built = await buildApp({
      quizLoader: new QuizLoader(tempDir),
      repository: new NoopSessionRepository(),
      timerSyncIntervalMs: 120,
      logger: false,
    });

    await built.app.listen({ host: '127.0.0.1', port: 0 });
    const address = built.app.server.address();
    assert.ok(address && typeof address === 'object');
    baseUrl = `http://127.0.0.1:${address.port}`;
    wsUrl = `ws://127.0.0.1:${address.port}/ws`;
  });

  afterEach(async () => {
    await built.app.close();
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('handles full REST lifecycle without leaking answers early', async () => {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { status: string; database: string };
    assert.equal(health.status, 'ok');
    assert.equal(health.database, 'unconfigured');

    const quizzesRes = await fetch(`${baseUrl}/api/quizzes`);
    assert.equal(quizzesRes.status, 200);
    const quizzesData = (await quizzesRes.json()) as { quizzes: Array<{ id: string }> };
    assert.equal(quizzesData.quizzes[0]!.id, 'net-quiz');

    const detailRes = await fetch(`${baseUrl}/api/quizzes/net-quiz`);
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()) as { questions: Array<Record<string, unknown>> };
    assert.equal('correctAnswer' in detail.questions[0]!, false);

    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ quizId: 'net-quiz' }),
    });
    assert.equal(createRes.status, 201);
    const room = (await createRes.json()) as { roomCode: string; hostToken: string };
    assert.match(room.roomCode, /^\d{6}$/);

    const joinRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/join`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ displayName: 'Ada', characterId: 'spark' }),
    });
    assert.equal(joinRes.status, 201);
    const participant = (await joinRes.json()) as { participantToken: string };

    // Unauthorized start fails
    const badStart = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/start`, {
      method: 'POST',
      headers: { 'x-host-token': 'invalid' },
    });
    assert.equal(badStart.status, 403);

    // Host starts quiz
    const startRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/start`, {
      method: 'POST',
      headers: { 'x-host-token': room.hostToken },
    });
    assert.equal(startRes.status, 200);

    // Participant submits answer
    const answerRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/answers`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-participant-token': participant.participantToken,
      },
      body: JSON.stringify({ questionIndex: 0, selectedOption: 1 }),
    });
    assert.equal(answerRes.status, 201);
    const ack = (await answerRes.json()) as Record<string, unknown>;
    assert.equal(ack.accepted, true);
    assert.equal('isCorrect' in ack, false);

    // Duplicate rejected with 409
    const dupRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/answers`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-participant-token': participant.participantToken,
      },
      body: JSON.stringify({ questionIndex: 0, selectedOption: 0 }),
    });
    assert.equal(dupRes.status, 409);

    // Results unavailable before quiz finishes
    const prematureResults = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/results`);
    assert.equal(prematureResults.status, 409);

    // Reveal & finish
    const revealRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/reveal`, {
      method: 'POST',
      headers: { 'x-host-token': room.hostToken },
    });
    assert.equal(revealRes.status, 200);
    const reveal = (await revealRes.json()) as { correctAnswer: number };
    assert.equal(reveal.correctAnswer, 1);

    const nextRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/next`, {
      method: 'POST',
      headers: { 'x-host-token': room.hostToken },
    });
    assert.equal(nextRes.status, 200);

    const resultsRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/results`);
    assert.equal(resultsRes.status, 200);
    const results = (await resultsRes.json()) as {
      leaderboard: Array<{ displayName: string; score: number }>;
    };
    assert.equal(results.leaderboard[0]!.displayName, 'Ada');
    assert.equal(results.leaderboard[0]!.score, 100);
  });

  it('streams real-time WebSocket events, validates messages, and supports reconnection', async () => {
    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ quizId: 'net-quiz' }),
    });
    const room = (await createRes.json()) as { roomCode: string; hostToken: string };

    const joinRes = await fetch(`${baseUrl}/api/rooms/${room.roomCode}/join`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ displayName: 'Grace', characterId: 'nova' }),
    });
    const participant = (await joinRes.json()) as {
      participantId: string;
      participantToken: string;
    };

    const hostWs = createWsCollector(wsUrl);
    const playerWs = createWsCollector(wsUrl);

    await Promise.all([hostWs.ready, playerWs.ready]);

    // Invalid JSON rejected cleanly
    playerWs.sendRaw('not json');
    const badJsonErr = await playerWs.waitFor('error');
    assert.equal(badJsonErr.payload.code, 'INVALID_JSON');

    hostWs.send({
      type: 'session:join',
      payload: { roomCode: room.roomCode, hostToken: room.hostToken },
    });
    const hostState = await hostWs.waitFor('room:state');
    assert.equal(hostState.payload.role, 'host');

    playerWs.send({
      type: 'session:join',
      payload: { roomCode: room.roomCode, participantToken: participant.participantToken },
    });
    const playerState = await playerWs.waitFor('room:state');
    assert.equal(playerState.payload.role, 'participant');

    const connectedEvt = await hostWs.waitFor('participant:connected');
    assert.equal(connectedEvt.payload.participantId, participant.participantId);

    // Participant cannot start quiz
    playerWs.send({ type: 'host:start' });
    const authErr = await playerWs.waitFor('error');
    assert.equal(authErr.payload.code, 'UNAUTHORIZED');

    // Host starts quiz
    hostWs.send({ type: 'host:start' });
    const playerQuestion = await playerWs.waitFor('question:changed');
    assert.equal(playerQuestion.payload.questionIndex, 0);
    assert.equal(
      'correctAnswer' in (playerQuestion.payload.question as Record<string, unknown>),
      false,
    );

    // Timer sync broadcasts during active question
    const syncEvent = await playerWs.waitFor('timer:sync');
    assert.equal(syncEvent.payload.questionIndex, 0);
    assert.ok(typeof syncEvent.payload.remainingMs === 'number');

    // Participant submits answer via WS
    playerWs.send({
      type: 'answer:submit',
      payload: { questionIndex: 0, selectedOption: 1 },
    });
    const ack = await playerWs.waitFor('answer:ack');
    assert.equal(ack.payload.accepted, true);
    assert.equal('isCorrect' in ack.payload, false);

    const progress = await hostWs.waitFor('answer:progress');
    assert.equal(progress.payload.answeredCount, 1);

    // Duplicate WS submission rejected
    playerWs.send({
      type: 'answer:submit',
      payload: { questionIndex: 0, selectedOption: 0 },
    });
    const dupErr = await playerWs.waitFor('error');
    assert.equal(dupErr.payload.code, 'ALREADY_ANSWERED');

    // Disconnect and reconnect with the same participantToken
    await playerWs.close();
    const disconnectedEvt = await hostWs.waitFor('participant:disconnected');
    assert.equal(disconnectedEvt.payload.participantId, participant.participantId);

    const reconnectedWs = createWsCollector(wsUrl);
    await reconnectedWs.ready;
    reconnectedWs.send({
      type: 'session:join',
      payload: { roomCode: room.roomCode, participantToken: participant.participantToken },
    });
    const reconnectedState = await reconnectedWs.waitFor('room:state');
    assert.equal(
      (reconnectedState.payload.self as { answeredCurrentQuestion: boolean }).answeredCurrentQuestion,
      true,
    );

    // Host reveals answer
    hostWs.send({ type: 'host:reveal' });
    const hostReveal = await hostWs.waitFor('answer:reveal');
    assert.equal(hostReveal.payload.correctAnswer, 1);
    assert.equal('yourResult' in hostReveal.payload, false);

    const playerReveal = await reconnectedWs.waitFor('answer:reveal');
    assert.equal(playerReveal.payload.correctAnswer, 1);
    assert.equal((playerReveal.payload.yourResult as { isCorrect: boolean }).isCorrect, true);
    assert.equal((playerReveal.payload.yourResult as { pointsAwarded: number }).pointsAwarded, 100);

    const leaderboardEvt = await reconnectedWs.waitFor('leaderboard:update');
    const entries = leaderboardEvt.payload.entries as Array<{ displayName: string; score: number }>;
    assert.equal(entries[0]!.displayName, 'Grace');
    assert.equal(entries[0]!.score, 100);

    // Finish quiz via host:next on final question
    hostWs.send({ type: 'host:next' });
    const finishedEvt = await reconnectedWs.waitFor('quiz:finished');
    assert.ok(finishedEvt.payload.results);

    await Promise.all([hostWs.close(), reconnectedWs.close()]);
  });
});

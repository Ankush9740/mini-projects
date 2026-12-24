import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  QuizLoader,
  toPublicQuizDetail,
  validateQuizDefinition,
} from '../src/services/quizLoader.js';
import { AppError } from '../src/services/errors.js';

function makeValidQuestion(index = 0) {
  return {
    question: `Question ${index + 1}`,
    options: ['Alpha', 'Beta', 'Gamma', 'Delta'] as [string, string, string, string],
    correctAnswer: index % 4,
    timeLimit: 15,
  };
}

function makeValidQuiz(questionCount = 2) {
  return {
    version: 1,
    title: 'Sample Validation Quiz',
    description: 'Used strictly inside automated tests',
    pointsPerCorrectAnswer: 100,
    questions: Array.from({ length: questionCount }, (_, idx) => makeValidQuestion(idx)),
  };
}

describe('Quizloom portable JSON v1 validation', () => {
  it('accepts valid quizzes with 1 and 50 questions', () => {
    const minQuiz = validateQuizDefinition(makeValidQuiz(1));
    assert.equal(minQuiz.version, 1);
    assert.equal(minQuiz.questions.length, 1);

    const maxQuiz = validateQuizDefinition(makeValidQuiz(50));
    assert.equal(maxQuiz.questions.length, 50);
  });

  it('accepts boundary timeLimit values (5 and 120 seconds)', () => {
    const quiz = makeValidQuiz(2);
    quiz.questions[0]!.timeLimit = 5;
    quiz.questions[1]!.timeLimit = 120;
    const validated = validateQuizDefinition(quiz);
    assert.equal(validated.questions[0]!.timeLimit, 5);
    assert.equal(validated.questions[1]!.timeLimit, 120);
  });

  it('rejects wrong version and unknown fields', () => {
    const badVersion = { ...makeValidQuiz(1), version: 2 };
    assert.throws(() => validateQuizDefinition(badVersion), AppError);

    const extraRootField = { ...makeValidQuiz(1), extra: true };
    assert.throws(() => validateQuizDefinition(extraRootField), AppError);

    const extraQuestionField = makeValidQuiz(1);
    (extraQuestionField.questions[0] as Record<string, unknown>).hint = 'nope';
    assert.throws(() => validateQuizDefinition(extraQuestionField), AppError);
  });

  it('rejects question counts outside 1..50', () => {
    assert.throws(() => validateQuizDefinition(makeValidQuiz(0)), AppError);
    assert.throws(() => validateQuizDefinition(makeValidQuiz(51)), AppError);
  });

  it('rejects questions without exactly four options', () => {
    const threeOptions = makeValidQuiz(1);
    (threeOptions.questions[0] as { options: string[] }).options = ['A', 'B', 'C'];
    assert.throws(() => validateQuizDefinition(threeOptions), AppError);

    const fiveOptions = makeValidQuiz(1);
    (fiveOptions.questions[0] as { options: string[] }).options = ['A', 'B', 'C', 'D', 'E'];
    assert.throws(() => validateQuizDefinition(fiveOptions), AppError);
  });

  it('rejects invalid correctAnswer and timeLimit values', () => {
    for (const badAnswer of [-1, 4, 1.5]) {
      const quiz = makeValidQuiz(1);
      quiz.questions[0]!.correctAnswer = badAnswer;
      assert.throws(() => validateQuizDefinition(quiz), AppError);
    }

    for (const badTime of [4, 121, 10.5]) {
      const quiz = makeValidQuiz(1);
      quiz.questions[0]!.timeLimit = badTime;
      assert.throws(() => validateQuizDefinition(quiz), AppError);
    }
  });

  it('rejects non-positive pointsPerCorrectAnswer', () => {
    const quiz = makeValidQuiz(1);
    quiz.pointsPerCorrectAnswer = 0;
    assert.throws(() => validateQuizDefinition(quiz), AppError);
  });

  it('loads valid files, skips invalid files, and blocks path traversal', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'parallax-quiz-test-'));
    try {
      await fs.writeFile(path.join(tempDir, 'valid-quiz.json'), JSON.stringify(makeValidQuiz(2)));
      await fs.writeFile(path.join(tempDir, 'broken.json'), '{ invalid json');
      await fs.writeFile(
        path.join(tempDir, 'bad-schema.json'),
        JSON.stringify({ version: 2, title: 'Bad' }),
      );

      const loader = new QuizLoader(tempDir);
      const list = await loader.listQuizzes();

      assert.equal(list.quizzes.length, 1);
      assert.equal(list.quizzes[0]!.id, 'valid-quiz');
      assert.equal(list.quizzes[0]!.questionCount, 2);
      assert.equal(list.quizzes[0]!.totalTimeSeconds, 30);
      assert.equal(list.invalidFiles.length, 2);

      const loaded = await loader.loadQuiz('valid-quiz');
      const publicDetail = toPublicQuizDetail('valid-quiz', loaded);
      assert.equal('correctAnswer' in publicDetail.questions[0]!, false);

      await assert.rejects(() => loader.loadQuiz('../secret'), AppError);
      await assert.rejects(() => loader.loadQuiz('missing-quiz'), (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.statusCode, 404);
        return true;
      });
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});

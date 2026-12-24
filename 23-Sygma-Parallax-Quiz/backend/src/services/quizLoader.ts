import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  quizDefinitionSchema,
  quizIdSchema,
  type PublicQuizDetail,
  type QuizDefinition,
  type QuizSummary,
} from '../types/quiz.js';
import { AppError } from './errors.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_QUIZZES_DIR = path.resolve(currentDir, '../../quizzes');

export function validateQuizDefinition(data: unknown): QuizDefinition {
  const result = quizDefinitionSchema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    throw new AppError(400, 'INVALID_QUIZ_FORMAT', 'Quiz does not match Quizloom portable JSON v1 format', issues);
  }
  return result.data;
}

export function toQuizSummary(id: string, quiz: QuizDefinition): QuizSummary {
  const totalTimeSeconds = quiz.questions.reduce((sum, q) => sum + q.timeLimit, 0);
  return {
    id,
    version: quiz.version,
    title: quiz.title,
    description: quiz.description,
    pointsPerCorrectAnswer: quiz.pointsPerCorrectAnswer,
    questionCount: quiz.questions.length,
    totalTimeSeconds,
  };
}

export function toPublicQuizDetail(id: string, quiz: QuizDefinition): PublicQuizDetail {
  return {
    ...toQuizSummary(id, quiz),
    questions: quiz.questions.map((q, index) => ({
      index,
      question: q.question,
      options: q.options,
      timeLimit: q.timeLimit,
    })),
  };
}

export interface QuizListResult {
  quizzes: QuizSummary[];
  invalidFiles: Array<{ file: string; reason: string }>;
}

export class QuizLoader {
  public readonly quizzesDir: string;

  constructor(quizzesDir: string = DEFAULT_QUIZZES_DIR) {
    this.quizzesDir = path.resolve(quizzesDir);
  }

  public async listQuizzes(): Promise<QuizListResult> {
    let entries: string[];
    try {
      entries = await fs.readdir(this.quizzesDir);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        return { quizzes: [], invalidFiles: [] };
      }
      throw error;
    }

    const jsonFiles = entries.filter((entry) => entry.toLowerCase().endsWith('.json')).sort();
    const quizzes: QuizSummary[] = [];
    const invalidFiles: Array<{ file: string; reason: string }> = [];

    for (const file of jsonFiles) {
      const quizId = file.slice(0, -'.json'.length);
      const idResult = quizIdSchema.safeParse(quizId);
      if (!idResult.success) {
        invalidFiles.push({ file, reason: 'Invalid quiz filename identifier' });
        continue;
      }

      try {
        const quiz = await this.loadQuiz(idResult.data);
        quizzes.push(toQuizSummary(idResult.data, quiz));
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'Unknown validation error';
        invalidFiles.push({ file, reason });
      }
    }

    return { quizzes, invalidFiles };
  }

  public async loadQuiz(quizId: string): Promise<QuizDefinition> {
    const idResult = quizIdSchema.safeParse(quizId);
    if (!idResult.success) {
      throw new AppError(400, 'INVALID_QUIZ_ID', 'Invalid quiz identifier');
    }

    const resolvedPath = path.resolve(this.quizzesDir, `${idResult.data}.json`);
    const relative = path.relative(this.quizzesDir, resolvedPath);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new AppError(400, 'INVALID_QUIZ_ID', 'Invalid quiz path');
    }

    let raw: string;
    try {
      raw = await fs.readFile(resolvedPath, 'utf8');
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        throw new AppError(404, 'QUIZ_NOT_FOUND', `Quiz "${idResult.data}" was not found`);
      }
      throw error;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      throw new AppError(400, 'INVALID_QUIZ_JSON', `Quiz "${idResult.data}" contains invalid JSON`);
    }

    return validateQuizDefinition(parsedJson);
  }
}

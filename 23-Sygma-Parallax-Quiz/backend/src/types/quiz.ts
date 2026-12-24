import { z } from 'zod';

export const QUIZ_MIN_QUESTIONS = 1;
export const QUIZ_MAX_QUESTIONS = 50;
export const QUIZ_OPTION_COUNT = 4;
export const QUESTION_MIN_TIME_LIMIT_SECONDS = 5;
export const QUESTION_MAX_TIME_LIMIT_SECONDS = 120;

export const quizIdSchema = z
  .string()
  .trim()
  .min(1, 'Quiz ID is required')
  .max(100, 'Quiz ID is too long')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Quiz ID must contain only letters, numbers, hyphens, and underscores');

export const quizQuestionSchema = z
  .object({
    question: z.string().trim().min(1, 'Question text is required').max(1000, 'Question text is too long'),
    options: z
      .tuple([
        z.string().trim().min(1, 'Option 1 is required').max(500, 'Option text is too long'),
        z.string().trim().min(1, 'Option 2 is required').max(500, 'Option text is too long'),
        z.string().trim().min(1, 'Option 3 is required').max(500, 'Option text is too long'),
        z.string().trim().min(1, 'Option 4 is required').max(500, 'Option text is too long'),
      ]),
    correctAnswer: z
      .number()
      .int('correctAnswer must be an integer')
      .min(0, 'correctAnswer must be between 0 and 3')
      .max(QUIZ_OPTION_COUNT - 1, 'correctAnswer must be between 0 and 3'),
    timeLimit: z
      .number()
      .int('timeLimit must be an integer number of seconds')
      .min(QUESTION_MIN_TIME_LIMIT_SECONDS, `timeLimit must be at least ${QUESTION_MIN_TIME_LIMIT_SECONDS} seconds`)
      .max(QUESTION_MAX_TIME_LIMIT_SECONDS, `timeLimit must be at most ${QUESTION_MAX_TIME_LIMIT_SECONDS} seconds`),
  })
  .strict();

export const quizDefinitionSchema = z
  .object({
    version: z.literal(1),
    title: z.string().trim().min(1, 'Quiz title is required').max(200, 'Quiz title is too long'),
    description: z.string().trim().max(2000, 'Quiz description is too long'),
    pointsPerCorrectAnswer: z
      .number()
      .int('pointsPerCorrectAnswer must be an integer')
      .min(1, 'pointsPerCorrectAnswer must be at least 1')
      .max(10_000, 'pointsPerCorrectAnswer must be at most 10000'),
    questions: z
      .array(quizQuestionSchema)
      .min(QUIZ_MIN_QUESTIONS, `Quiz must contain at least ${QUIZ_MIN_QUESTIONS} question`)
      .max(QUIZ_MAX_QUESTIONS, `Quiz must contain at most ${QUIZ_MAX_QUESTIONS} questions`),
  })
  .strict();

export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type QuizDefinition = z.infer<typeof quizDefinitionSchema>;

export interface QuizSummary {
  id: string;
  version: 1;
  title: string;
  description: string;
  pointsPerCorrectAnswer: number;
  questionCount: number;
  totalTimeSeconds: number;
}

export interface PublicQuizQuestion {
  index: number;
  question: string;
  options: [string, string, string, string];
  timeLimit: number;
}

export interface PublicQuizDetail extends QuizSummary {
  questions: PublicQuizQuestion[];
}

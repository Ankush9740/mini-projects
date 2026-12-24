import type { FastifyPluginAsync } from 'fastify';
import { toPublicQuizDetail, type QuizLoader } from '../services/quizLoader.js';

export interface QuizzesRouteOptions {
  quizLoader: QuizLoader;
}

export const quizzesRoutes: FastifyPluginAsync<QuizzesRouteOptions> = async (app, options) => {
  const { quizLoader } = options;

  app.get('/api/quizzes', async () => {
    const result = await quizLoader.listQuizzes();
    return {
      quizzes: result.quizzes,
      invalidFiles: result.invalidFiles,
    };
  });

  app.get<{ Params: { quizId: string } }>('/api/quizzes/:quizId', async (request) => {
    const quiz = await quizLoader.loadQuiz(request.params.quizId);
    return toPublicQuizDetail(request.params.quizId, quiz);
  });
};

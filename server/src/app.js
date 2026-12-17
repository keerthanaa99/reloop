import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { getDbState } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import returnsRoutes from './routes/returns.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const database = getDbState();
    res.status(200).json({
      data: {
        status: 'ok',
        database,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/returns', returnsRoutes);
  app.use('/api/analytics', analyticsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;

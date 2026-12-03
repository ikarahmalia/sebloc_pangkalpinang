import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { checkDbConnection } from './config/db.js';
import authRoutes from './routes/auth.js';
import placesRoutes from './routes/places.js';
import categoriesRoutes from './routes/categories.js';
import favoritesRoutes from './routes/favorites.js';
import adminRoutes from './routes/admin.js';

export function createBackendApp() {
  const app = express();

  const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    const dbOk = await checkDbConnection();
    res.json({
      status: dbOk ? 'ok' : 'degraded',
      database: dbOk ? 'mysql-connected' : 'mysql-unreachable',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/places', placesRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/favorites', favoritesRoutes);
  app.use('/api/admin', adminRoutes);

  return app;
}

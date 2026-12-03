import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { checkDbConnection } from './backend/src/config/db.js';
import authRoutes from './backend/src/routes/auth.js';
import placesRoutes from './backend/src/routes/places.js';
import categoriesRoutes from './backend/src/routes/categories.js';
import favoritesRoutes from './backend/src/routes/favorites.js';
import adminRoutes from './backend/src/routes/admin.js';
import { createPreviewApiRouter } from './src/server/previewApi.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json());
  app.use(cookieParser());

  // Use MySQL 8.4.3 directly when configured and reachable; otherwise mount preview geospatial adapter
  const hasMysqlEnv = Boolean(process.env.MYSQL_HOST);
  const mysqlReady = hasMysqlEnv ? await checkDbConnection() : false;

  if (mysqlReady) {
    console.log('SELBOC: Terhubung ke database MySQL 8.4.3 (`sebloc`).');
    app.get('/api/health', (_req, res) => {
      res.json({ status: 'ok', database: 'mysql-connected' });
    });
    app.use('/api/auth', authRoutes);
    app.use('/api/places', placesRoutes);
    app.use('/api/categories', categoriesRoutes);
    app.use('/api/favorites', favoritesRoutes);
    app.use('/api/admin', adminRoutes);
  } else {
    console.log('SELBOC: Mode Preview Geospasial aktif (menunggu MySQL lokal saat dijalankan di Laragon).');
    app.use('/api', createPreviewApiRouter());
  }

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SELBOC App berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

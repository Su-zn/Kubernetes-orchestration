import express from 'express';
import jobsRouter from './routes/jobs.js';
import { logger } from './logger.js';

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info({ method: req.method, path: req.originalUrl, status: res.statusCode, durationMs: Date.now() - start }, 'http request');
  });
  next();
});

const PORT = 3000;

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/', (_req, res) => {
  res.json({ message: 'server is up and running' });
});

app.use('/jobs', jobsRouter);

const server = app.listen(PORT, () => {
  logger.info({ port: PORT }, 'server started');
});

async function shutdown(signal) {
  logger.info({ signal }, 'shutting down server');
  server.close(() => {
    logger.info('server closed');
    process.exit(0);
  });
  setTimeout(() => {
    logger.error('force shutdown');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
import { getJobDispatcherScheduler, getJobCriScheduler, getJobWatcherScheduler } from './queues/queues.js';
import { getJobDispatchWorker, getJobCriWorker, getJobWatcherWorker } from './queues/workers.js';
import { logger } from './logger.js';

async function init() {
  await Promise.all([
    getJobDispatcherScheduler().upsertJobScheduler('job-dispatch-scheduler', { every: 2000 }),
    getJobCriScheduler().upsertJobScheduler('job-cri-scheduler', { every: 5000 }),
    getJobWatcherScheduler().upsertJobScheduler('job-watcher-scheduler', { every: 10000 }),
  ]);
  getJobDispatchWorker();
  getJobCriWorker();
  getJobWatcherWorker();
  logger.info('schedulers and workers initialized');
}

async function shutdown(signal) {
  logger.info({ signal }, 'shutting down');
  await Promise.all([
    getJobDispatchWorker().close(),
    getJobCriWorker().close(),
    getJobWatcherWorker().close(),
    getJobDispatcherScheduler().close(),
    getJobCriScheduler().close(),
    getJobWatcherScheduler().close(),
  ]);
  logger.info('shutdown complete');
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

init().catch((err) => logger.error({ err }, 'scheduler init failed'));
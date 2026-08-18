import { Queue } from 'bullmq';
import { redisConnection } from './connection.js';

let _jobDispatcherScheduler;
let _jobCriScheduler;
let _jobWatcherScheduler;

export function getJobDispatcherScheduler() {
  if (!_jobDispatcherScheduler) _jobDispatcherScheduler = new Queue('job-dispatcher', { connection: redisConnection });
  return _jobDispatcherScheduler;
}

export function getJobCriScheduler() {
  if (!_jobCriScheduler) _jobCriScheduler = new Queue('job-cri-scheduler', { connection: redisConnection });
  return _jobCriScheduler;
}

export function getJobWatcherScheduler() {
  if (!_jobWatcherScheduler) _jobWatcherScheduler = new Queue('job-watcher', { connection: redisConnection });
  return _jobWatcherScheduler;
}
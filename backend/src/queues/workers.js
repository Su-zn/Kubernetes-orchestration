import { Worker } from 'bullmq';
import db from '../db/index.js';
import { jobStatusEnumValues, jobstable } from '../db/schema.js';
import { inArray, sql, eq } from 'drizzle-orm';
import { docker } from '../docker/client.js';
import { logger } from '../logger.js';
import { redisConnection } from './connection.js';
import { readContainerLogs, appendJobEvent } from '../services/jobs.js';

const [SUBMITTED, RUNNABLE, RUNNING, SUCCEEDED, FAILED] = jobStatusEnumValues;

let _jobDispatchWorker;
let _jobCriWorker;
let _jobWatcherWorker;

const claimJobs = (tx, state, limit) =>
  tx.execute(sql`
    select id
    from ${jobstable}
    where ${jobstable.state} = ${state}
    order by ${jobstable.createdAt} asc
    for update skip locked
    limit ${limit};
  `);

const pullImage = (image) =>
  new Promise((resolve, reject) => {
    docker.pull(image, (err, stream) => {
      if (err) return reject(err);
      docker.modem.followProgress(stream, (err2) => (err2 ? reject(err2) : resolve()), () => {});
    });
  });

function createJobDispatchWorker() {
  return new Worker(
    'job-dispatcher',
    async () => {
      await db.transaction(async (tx) => {
        const { rows } = await claimJobs(tx, SUBMITTED, 5);
        const jobIds = rows.map((r) => r.id);
        if (jobIds.length > 0) {
          logger.info({ count: jobIds.length }, 'dispatching submitted jobs');
          await tx.update(jobstable).set({ state: RUNNABLE }).where(inArray(jobstable.id, jobIds));
          for (const jobId of jobIds) {
            await appendJobEvent(tx, jobId, 'dispatched → RUNNABLE');
          }
        }
      });
    },
    { connection: redisConnection }
  );
}

function createJobCriWorker() {
  return new Worker(
    'job-cri-scheduler',
    async () => {
      const jobIds = [];
      try {
        await db.transaction(async (tx) => {
          const { rows } = await claimJobs(tx, RUNNABLE, 1);
          for (const { id: jobId } of rows) {
            jobIds.push(jobId);
            const [job] = await tx.select().from(jobstable).where(eq(jobstable.id, jobId));
            const tag = `${job.image}:latest`;
            const images = await docker.listImages({ filters: { reference: [tag] } });
            if (images.length === 0) {
              logger.info({ image: tag }, 'pulling image');
              await pullImage(tag);
              await appendJobEvent(tx, jobId, `image pulled: ${tag}`);
            }
            const container = await docker.createContainer({
              image: tag,
              Tty: false,
              HostConfig: { AutoRemove: false },
              Cmd: job.cmd ? job.cmd.trim().split(/\s+/) : [],
            });
            await container.start();
            logger.info({ containerId: container.id, jobId }, 'started container');
            await tx.update(jobstable).set({ state: RUNNING, containerId: container.id }).where(eq(jobstable.id, jobId));
            await appendJobEvent(tx, jobId, `container started: ${container.id.slice(0, 12)}`);
          }
        });
      } catch (err) {
        logger.error({ err, jobIds }, 'failed to start container');
        if (jobIds.length > 0) {
          await db.update(jobstable).set({ state: FAILED }).where(inArray(jobstable.id, jobIds));
          for (const jobId of jobIds) {
            await appendJobEvent(db, jobId, 'failed to start container');
          }
        }
      }
    },
    { connection: redisConnection }
  );
}

function createJobWatcherWorker() {
  return new Worker(
    'job-watcher',
    async () => {
      await db.transaction(async (tx) => {
        const { rows } = await claimJobs(tx, RUNNING, 1);
        for (const { id: jobId } of rows) {
          const [job] = await tx.select().from(jobstable).where(eq(jobstable.id, jobId));
          if (!job.containerId) continue;
          const container = docker.getContainer(job.containerId);
          const { State } = await container.inspect();
          if (State.Status === 'exited') {
            let logs = '';
            try {
              logs = await readContainerLogs(job.containerId);
            } catch (err) {
              logger.warn({ err, containerId: job.containerId, jobId }, 'failed to capture logs on exit');
            }
            await tx.update(jobstable).set({ state: SUCCEEDED, logs }).where(eq(jobstable.id, jobId));
            await appendJobEvent(tx, jobId, 'container exited → SUCCEEDED');
            try {
              await container.remove();
              await appendJobEvent(tx, jobId, 'container removed');
              logger.info({ containerId: job.containerId, jobId }, 'removed container');
            } catch (err) {
              logger.warn({ err, containerId: job.containerId, jobId }, 'failed to remove container');
            }
          }
        }
      });
    },
    { connection: redisConnection }
  );
}

export function getJobDispatchWorker() {
  if (!_jobDispatchWorker) _jobDispatchWorker = createJobDispatchWorker();
  return _jobDispatchWorker;
}

export function getJobCriWorker() {
  if (!_jobCriWorker) _jobCriWorker = createJobCriWorker();
  return _jobCriWorker;
}

export function getJobWatcherWorker() {
  if (!_jobWatcherWorker) _jobWatcherWorker = createJobWatcherWorker();
  return _jobWatcherWorker;
}
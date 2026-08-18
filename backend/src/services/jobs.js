import { eq, desc, and, sql } from 'drizzle-orm';
import db from '../db/index.js';
import { jobStatusEnumValues, jobstable } from '../db/schema.js';
import { docker } from '../docker/client.js';
import { logger } from '../logger.js';

export async function listJobs({ state, limit = 20, offset = 0 }) {
  const conditions = [];
  if (state && jobStatusEnumValues.includes(state)) {
    conditions.push(eq(jobstable.state, state));
  }
  const jobs = await db
    .select()
    .from(jobstable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(jobstable.createdAt))
    .limit(limit)
    .offset(offset);
  return { jobs, limit, offset };
}

export async function getJob(id) {
  const [job] = await db.select().from(jobstable).where(eq(jobstable.id, id));
  return job;
}

export function appendJobEvent(client, id, message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  return client
    .update(jobstable)
    .set({
      events: sql`coalesce(${jobstable.events} || E'\n', '') || ${line}`,
    })
    .where(eq(jobstable.id, id));
}

export async function createJob({ image, cmd = null }) {
  const [insertResult] = await db.insert(jobstable).values({ image, cmd }).returning({ id: jobstable.id });
  await appendJobEvent(db, insertResult.id, `job submitted — image: ${image}${cmd ? `, cmd: ${cmd}` : ''}`);
  logger.info({ jobId: insertResult.id, image }, 'job created');
  return insertResult.id;
}

function demuxLogs(buf) {
  const lines = [];
  let offset = 0;
  while (offset + 8 <= buf.length) {
    const size = buf.readUInt32BE(offset + 4);
    offset += 8;
    if (offset + size > buf.length) break;
    lines.push(buf.toString('utf8', offset, offset + size));
    offset += size;
  }
  return lines.join('');
}

export async function readContainerLogs(containerId, tail = 1000) {
  return new Promise((resolve, reject) => {
    const container = docker.getContainer(containerId);
    container.logs({ stdout: true, stderr: true, tail }, (err, data) => {
      if (err) return reject(err);
      if (Buffer.isBuffer(data)) return resolve(demuxLogs(data));
      if (data && typeof data.on === 'function') {
        const chunks = [];
        data.on('data', (c) => chunks.push(c));
        data.on('error', reject);
        data.on('end', () => resolve(demuxLogs(Buffer.concat(chunks))));
        data.on('close', () => resolve(demuxLogs(Buffer.concat(chunks))));
        return;
      }
      resolve('');
    });
  });
}

export async function getJobLogs(id) {
  const job = await getJob(id);
  if (!job) return null;
  const events = job.events || '';
  if (job.logs) return { logs: job.logs, events, source: 'stored' };
  if (job.state === 'RUNNING' && job.containerId) {
    try {
      const logs = await readContainerLogs(job.containerId);
      return { logs, events, source: 'live' };
    } catch (err) {
      logger.warn({ err, jobId: id }, 'failed to read live container logs');
      return { logs: '', events, source: 'live' };
    }
  }
  return { logs: '', events, source: 'none' };
}

export async function cancelJob(id) {
  const [job] = await db.select().from(jobstable).where(eq(jobstable.id, id));
  if (!job) return { success: false, reason: 'not_found' };

  const terminalStates = ['SUCCEEDED', 'FAILED'];
  if (terminalStates.includes(job.state)) {
    return { success: false, reason: 'already_terminal', state: job.state };
  }

  if (job.state === 'RUNNING' && job.containerId) {
    let logs = '';
    try {
      logs = await readContainerLogs(job.containerId);
    } catch (err) {
      logger.warn({ err, jobId: id }, 'failed to capture logs before kill');
    }
    try {
      const container = docker.getContainer(job.containerId);
      await container.kill();
      await container.remove();
      logger.info({ jobId: id, containerId: job.containerId }, 'killed running container');
    } catch (err) {
      logger.warn({ err, jobId: id, containerId: job.containerId }, 'failed to kill container');
    }
    await db.update(jobstable).set({ state: 'FAILED', logs }).where(eq(jobstable.id, id));
    await appendJobEvent(db, id, 'job cancelled — container killed');
    logger.info({ jobId: id, previousState: job.state }, 'job cancelled');
    return { success: true };
  }

  await db.update(jobstable).set({ state: 'FAILED' }).where(eq(jobstable.id, id));
  await appendJobEvent(db, id, 'job cancelled');
  logger.info({ jobId: id, previousState: job.state }, 'job cancelled');
  return { success: true };
}
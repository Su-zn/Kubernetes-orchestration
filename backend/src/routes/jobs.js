import { Router } from 'express';
import * as jobsService from '../services/jobs.js';

const router = Router();

router.post('/', async (req, res) => {
  const { image, cmd = null } = req.body;
  if (!image) {
    return res.status(400).json({ error: 'image is required' });
  }
  const jobId = await jobsService.createJob({ image, cmd });
  res.status(201).json({ jobId });
});

router.get('/', async (req, res) => {
  const { state, limit = '20', offset = '0' } = req.query;
  const result = await jobsService.listJobs({
    state,
    limit: parseInt(limit),
    offset: parseInt(offset),
  });
  res.json(result);
});

router.get('/:id/logs', async (req, res) => {
  const result = await jobsService.getJobLogs(req.params.id);
  if (!result) {
    return res.status(404).json({ error: 'job not found' });
  }
  res.json(result);
});

router.get('/:id', async (req, res) => {
  const job = await jobsService.getJob(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'job not found' });
  }
  res.json({ job });
});

router.delete('/:id', async (req, res) => {
  const result = await jobsService.cancelJob(req.params.id);
  if (!result.success) {
    const status = result.reason === 'not_found' ? 404 : 409;
    return res.status(status).json({ error: result.reason, state: result.state });
  }
  res.json({ success: true });
});

export default router;
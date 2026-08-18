export const JOB_STATES = ['SUBMITTED', 'RUNNABLE', 'RUNNING', 'SUCCEEDED', 'FAILED'];

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  listJobs({ limit = 100, offset = 0 } = {}) {
    const params = new URLSearchParams({ limit, offset });
    return request(`/jobs?${params}`);
  },

  getJob(id) {
    return request(`/jobs/${id}`);
  },

  getJobLogs(id) {
    return request(`/jobs/${id}/logs`);
  },

  createJob({ image, cmd }) {
    return request('/jobs', { method: 'POST', body: JSON.stringify({ image, cmd: cmd || null }) });
  },

  cancelJob(id) {
    return request(`/jobs/${id}`, { method: 'DELETE' });
  },

  health() {
    return request('/health');
  },
};
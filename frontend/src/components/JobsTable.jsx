import { useState } from 'react';
import { api } from '../api.js';
import StatusBadge from './StatusBadge.jsx';

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

function shortId(id) {
  return id ? id.slice(0, 8) : '—';
}

export default function JobsTable({ jobs, filter, loading, onRefresh, lastRefreshed, loadError, onSelect, selectedId }) {
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState(null);

  const cancel = async (e, job) => {
    e.stopPropagation();
    if (!window.confirm(`Cancel job ${shortId(job.id)}? Running container will be killed.`)) return;
    setCancellingId(job.id);
    setCancelError(null);
    try {
      await api.cancelJob(job.id);
      onRefresh();
    } catch (err) {
      setCancelError(`${shortId(job.id)}: ${err.message}`);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="panel table-panel">
      <div className="table-panel__head">
        <div>
          <h2 className="panel__title" style={{ margin: 0 }}>
            Jobs
          </h2>
          <p className="table-panel__sub">
            {loading ? 'refreshing…' : `${jobs.length} shown`}
            {lastRefreshed && ` · updated ${lastRefreshed.toLocaleTimeString()}`}
          </p>
        </div>
        {loadError && <span className="refresh refresh--err">{loadError}</span>}
      </div>

      {cancelError && (
        <p className="form-feedback form-feedback--err" role="alert">
          {cancelError}
        </p>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>State</th>
              <th>Image</th>
              <th>Container</th>
              <th>Command</th>
              <th>Created</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr
                key={job.id}
                onClick={() => onSelect(job)}
                className={selectedId === job.id ? 'row--selected' : ''}
                title="View details & logs"
              >
                <td>
                  <StatusBadge state={job.state} />
                </td>
                <td className="mono">{job.image}</td>
                <td className="mono muted">{shortId(job.containerId)}</td>
                <td className="mono muted">{job.cmd || '—'}</td>
                <td className="muted">{formatDate(job.createdAt)}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn--sm btn--danger"
                    disabled={cancellingId === job.id || ['SUCCEEDED', 'FAILED'].includes(job.state)}
                    onClick={(e) => cancel(e, job)}
                    title={['SUCCEEDED', 'FAILED'].includes(job.state) ? 'Already finished' : 'Cancel / kill'}
                  >
                    {cancellingId === job.id ? <span className="spinner" /> : 'Cancel'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && jobs.length === 0 && (
          <div className="empty">No {filter ? filter.toLowerCase() : ''} jobs to display.</div>
        )}
      </div>
    </section>
  );
}
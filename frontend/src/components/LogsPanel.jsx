import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import StatusBadge from './StatusBadge.jsx';

function formatEventTime(iso) {
  const m = /\[(.*?)\]/.exec(iso);
  if (!m) return iso;
  const d = new Date(m[1]);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString();
}

export default function LogsPanel({ job }) {
  const [logs, setLogs] = useState('');
  const [events, setEvents] = useState('');
  const [source, setSource] = useState('none');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const termRef = useRef(null);
  const stickToBottom = useRef(true);

  const load = async () => {
    if (!job) return;
    setLoading(true);
    setError(null);
    try {
      const result = await api.getJobLogs(job.id);
      setLogs(result.logs || '');
      setEvents(result.events || '');
      setSource(result.source);
    } catch (err) {
      setError(err.message);
      setLogs('');
      setEvents('');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLogs('');
    setEvents('');
    setSource('none');
    setError(null);
    if (job) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);

  const isRunning = job?.state === 'RUNNING';
  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, job?.id]);

  useEffect(() => {
    const el = termRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [logs, events]);

  const onScroll = () => {
    const el = termRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  const eventLines = events ? events.split('\n').filter(Boolean) : [];
  const outputLines = logs ? logs.split('\n').filter((l) => l !== '') : [];
  const hasContent = eventLines.length > 0 || outputLines.length > 0;

  return (
    <aside className="panel logs-panel">
      <div className="logs-panel__header">
        <div className="logs-panel__title">
          <h2 className="panel__title" style={{ margin: 0 }}>
            Logs
          </h2>
          {job && (
            <span className="logs-panel__job mono">
              {job.image}
              {job.cmd ? ` · ${job.cmd}` : ''}
            </span>
          )}
        </div>
        <div className="logs-panel__actions">
          {job && <StatusBadge state={job.state} />}
          <button type="button" className="btn btn--sm" onClick={load} disabled={!job}>
            {loading ? <span className="spinner" /> : 'Refresh'}
          </button>
        </div>
      </div>

      {error && <p className="form-feedback form-feedback--err">{error}</p>}

      {!job ? (
        <div className="empty">Select a job to view its lifecycle and container logs.</div>
      ) : (
        <pre className="terminal" ref={termRef} onScroll={onScroll} tabIndex="0" aria-label={`Logs for ${job.image}`}>
          {!hasContent ? (
            <span className="terminal__hint">
              {source === 'none' ? 'Waiting for the job to be picked up…' : 'No output yet.'}
            </span>
          ) : (
            <>
              {eventLines.map((line, i) => {
                const sep = line.indexOf(']');
                const time = formatEventTime(line.slice(0, sep + 1));
                const msg = sep >= 0 ? line.slice(sep + 1).trim() : line;
                return (
                  <div key={`e${i}`} className="terminal__event">
                    <span className="terminal__time">{time}</span>
                    <span className="terminal__msg">{msg}</span>
                  </div>
                );
              })}
              {outputLines.length > 0 && (
                <>
                  <div className="terminal__sep">── container output ─────────────────────────────</div>
                  {outputLines.map((line, i) => (
                    <div key={`o${i}`} className="terminal__output">
                      {line}
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </pre>
      )}

      {job && (
        <div className="logs-panel__meta mono muted">
          {source === 'live'
            ? 'Live — streaming from running container'
            : source === 'stored'
              ? 'Captured on completion'
              : 'Waiting for container'}
        </div>
      )}
    </aside>
  );
}
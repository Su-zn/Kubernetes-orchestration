import { JOB_STATES } from '../api.js';

export default function StatsBar({ jobs, filter, onFilter }) {
  const counts = Object.fromEntries(JOB_STATES.map((s) => [s, 0]));
  for (const job of jobs) {
    if (counts[job.state] !== undefined) counts[job.state] += 1;
  }

  return (
    <div className="stats-bar">
      <button
        type="button"
        className={`stat-card stat-card--all ${filter === null ? 'stat-card--active' : ''}`}
        onClick={() => onFilter(null)}
        aria-pressed={filter === null}
      >
        <div className="stat-card__label">Total</div>
        <div className="stat-card__value">{jobs.length}</div>
        <div className="stat-card__hint">all jobs</div>
      </button>
      {JOB_STATES.map((state) => (
        <button
          key={state}
          type="button"
          className={`stat-card ${filter === state ? 'stat-card--active' : ''}`}
          onClick={() => onFilter(state)}
          aria-pressed={filter === state}
        >
          <div className="stat-card__label">{state.toLowerCase()}</div>
          <div className="stat-card__value">
            <span className={`stat-card__dot stat-card__dot--${state.toLowerCase()}`} aria-hidden="true" />
            {counts[state]}
          </div>
          <div className="stat-card__hint">jobs</div>
        </button>
      ))}
    </div>
  );
}
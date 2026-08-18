const icons = {
  dashboard: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  ),
  jobs: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.3 7L12 12l8.7-5" />
      <path d="M12 22V12" />
    </svg>
  ),
  workers: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  ),
  api: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" />
    </svg>
  ),
};

export default function Sidebar({ filter, onFilter }) {
  const nav = [
    { key: 'dashboard', label: 'Dashboard', icon: icons.dashboard, action: () => onFilter(null) },
    { key: 'jobs', label: 'Jobs', icon: icons.jobs, action: () => onFilter(null) },
  ];
  const states = [
    { key: 'SUBMITTED', label: 'Submitted' },
    { key: 'RUNNABLE', label: 'Runnable' },
    { key: 'RUNNING', label: 'Running' },
    { key: 'SUCCEEDED', label: 'Succeeded' },
    { key: 'FAILED', label: 'Failed' },
  ];

  const activeSection = filter === null ? 'dashboard' : 'jobs';

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="brand__mark" aria-hidden="true">
          K
        </div>
        <div>
          <div className="brand__name">Kubes</div>
          <div className="brand__sub">Job orchestration</div>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Main navigation">
        <div className="sidebar__group">Overview</div>
        {nav.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`sidebar__item ${activeSection === item.key ? 'sidebar__item--active' : ''}`}
            onClick={item.action}
            aria-current={activeSection === item.key ? 'page' : undefined}
          >
            <span className="sidebar__icon">{item.icon}</span>
            {item.label}
          </button>
        ))}

        <div className="sidebar__group">Filters</div>
        {states.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`sidebar__item ${filter === s.key ? 'sidebar__item--active' : ''}`}
            onClick={() => onFilter(s.key)}
          >
            <span className={`sidebar__dot sidebar__dot--${s.key.toLowerCase()}`} />
            {s.label}
          </button>
        ))}
      </nav>

      <div className="sidebar__foot">
        <div className="sidebar__health">
          <span className="sidebar__health-label">API status</span>
          <span className="sidebar__health-value mono">v1 · :3000</span>
        </div>
      </div>
    </aside>
  );
}
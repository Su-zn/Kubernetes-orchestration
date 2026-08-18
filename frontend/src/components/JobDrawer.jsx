import StatusBadge from './StatusBadge.jsx';

export default function JobDrawer({ job, onClose }) {
  if (!job) return null;

  const items = [
    ['Image', job.image],
    ['Container ID', job.containerId || '—'],
    ['Command', job.cmd || '—'],
    ['Created', job.createdAt ? new Date(job.createdAt).toLocaleString() : '—'],
    ['Updated', job.updatedAt ? new Date(job.updatedAt).toLocaleString() : '—'],
  ];

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Job details">
        <div className="drawer__header">
          <div className="drawer__head-group">
            <h2 className="drawer__title">Job details</h2>
            <StatusBadge state={job.state} />
          </div>
          <button type="button" className="drawer__close" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>
        <div className="drawer__body">
          <div className="drawer__id mono muted">{job.id}</div>
          <div className="detail-grid">
            {items.map(([label, value]) => (
              <div className="detail-item" key={label}>
                <div className="detail-item__label">{label}</div>
                <div className="detail-item__value">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import HealthIndicator from './components/HealthIndicator.jsx';
import Sidebar from './components/Sidebar.jsx';
import StatsBar from './components/StatsBar.jsx';
import SubmitModal from './components/SubmitModal.jsx';
import JobsTable from './components/JobsTable.jsx';
import LogsPanel from './components/LogsPanel.jsx';
import JobDrawer from './components/JobDrawer.jsx';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [drawerJob, setDrawerJob] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  const fetchJobs = useCallback(async () => {
    try {
      const result = await api.listJobs({ limit: 200 });
      setJobs(result.jobs);
      setLoadError(null);
      setLastRefreshed(new Date());
      setSelected((prev) => {
        if (!prev) return prev;
        const updated = result.jobs.find((j) => j.id === prev.id);
        return updated || prev;
      });
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
    const id = setInterval(fetchJobs, 5000);
    return () => clearInterval(id);
  }, [fetchJobs]);

  const openDetails = (job) => {
    api.getJob(job.id).then(({ job: full }) => setDrawerJob(full)).catch(() => setDrawerJob(job));
  };

  const filtered = filter ? jobs.filter((j) => j.state === filter) : jobs;

  return (
    <div className="layout">
      <Sidebar filter={filter} onFilter={setFilter} />

      <main className="main">
        <header className="topbar">
          <div>
            <h1 className="topbar__title">Dashboard</h1>
            <p className="topbar__subtitle">
              {jobs.length} jobs · {filter ? `${filter.toLowerCase()} view` : 'all states'}
            </p>
          </div>
          <div className="topbar__actions">
            <HealthIndicator />
            <button
              type="button"
              className="btn btn--ghost"
              onClick={fetchJobs}
              disabled={loading}
              title="Refresh"
              aria-label="Refresh jobs"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
              </svg>
            </button>
            <button type="button" className="btn btn--primary" onClick={() => setModalOpen(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New job
            </button>
          </div>
        </header>

        <StatsBar jobs={jobs} filter={filter} onFilter={setFilter} />

        <div className="dashboard-grid">
          <div className="dashboard-main">
            <JobsTable
              jobs={filtered}
              filter={filter}
              loading={loading}
              selectedId={selected?.id}
              onRefresh={fetchJobs}
              lastRefreshed={lastRefreshed}
              loadError={loadError}
              onSelect={(job) => {
                setSelected(job);
                openDetails(job);
              }}
            />
          </div>

          <LogsPanel job={selected} />
        </div>

        <footer className="app-footer">
          Kubes · BullMQ workers · Postgres · Redis · Docker
        </footer>
      </main>

      <SubmitModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={fetchJobs} />
      <JobDrawer job={drawerJob} onClose={() => setDrawerJob(null)} />
    </div>
  );
}
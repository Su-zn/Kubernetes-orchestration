import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function HealthIndicator() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        await api.health();
        if (active) setStatus('ok');
      } catch {
        if (active) setStatus('down');
      }
    };
    check();
    const id = setInterval(check, 10000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const label = status === 'ok' ? 'API online' : status === 'down' ? 'API unreachable' : 'checking…';

  return (
    <div className="health" role="status" aria-atomic="true" aria-live="polite">
      <span className={`health__dot ${status === 'ok' ? 'health__dot--ok' : status === 'down' ? 'health__dot--down' : ''}`} />
      {label}
    </div>
  );
}
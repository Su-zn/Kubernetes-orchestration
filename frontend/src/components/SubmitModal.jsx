import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

const SUGGESTIONS = ['alpine', 'nginx', 'node:22-alpine', 'redis'];

export default function SubmitModal({ open, onClose, onCreated }) {
  const [image, setImage] = useState('');
  const [cmd, setCmd] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [submittedId, setSubmittedId] = useState(null);
  const imageRef = useRef(null);
  const cmdRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setImage('');
    setCmd('');
    setFeedback(null);
    setSubmittedId(null);
    setBusy(false);
    imageRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!image.trim()) {
      setFeedback({ kind: 'err', text: 'Image is required' });
      imageRef.current?.focus();
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const { jobId } = await api.createJob({ image: image.trim(), cmd: cmd.trim() });
      setSubmittedId(jobId);
      setImage('');
      setCmd('');
      onCreated();
    } catch (err) {
      setFeedback({ kind: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const pick = (s) => {
    setImage(s);
    imageRef.current?.focus();
    setFeedback(null);
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={busy ? undefined : onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label="Submit job" aria-describedby="submit-subtitle">
        <div className="modal__header">
          <div className="modal__head-group">
            <div className="modal__icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <path d="M12 8v8M8 12h8" />
              </svg>
            </div>
            <div>
              <h2 className="modal__title">Submit job</h2>
              <p className="modal__subtitle" id="submit-subtitle">
                Run a container from any Docker image
              </p>
            </div>
          </div>
          <button type="button" className="drawer__close" onClick={onClose} aria-label="Close" disabled={busy}>
            &times;
          </button>
        </div>

        <form className="modal__body" onSubmit={submit}>
          <div className="field">
            <label className="field__label" htmlFor="modal-image">
              Image
            </label>
            <input
              id="modal-image"
              ref={imageRef}
              className="input"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="nginx:latest"
              autoComplete="off"
              spellCheck="false"
              required
            />
            <div className="quick" role="group" aria-label="Popular images">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`quick__chip ${image === s ? 'quick__chip--active' : ''}`}
                  onClick={() => pick(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="modal-cmd">
              Command <span className="field__hint">(optional)</span>
            </label>
            <input
              id="modal-cmd"
              ref={cmdRef}
              className="input"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              placeholder="sleep 30"
              autoComplete="off"
              spellCheck="false"
            />
          </div>

          {submittedId && (
            <div className="submit-success" role="status" aria-live="polite" aria-atomic="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
              <span>
                Job submitted <span className="mono">{submittedId.slice(0, 8)}</span> — it will appear in the table
              </span>
            </div>
          )}

          {feedback && (
            <p className={`form-feedback form-feedback--${feedback.kind}`} role="alert">
              {feedback.text}
            </p>
          )}

          <div className="modal__footer">
            <button type="button" className="btn" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner" /> Running…
                </>
              ) : (
                <>
                  Run job
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
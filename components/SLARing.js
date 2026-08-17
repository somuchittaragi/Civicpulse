import { SLA_HOURS } from '../lib/constants';

export default function SLARing({ complaint }) {
  if (complaint.status !== 'Submitted') return null;

  const thresholdMs = SLA_HOURS * 60 * 60 * 1000;
  const elapsed = Date.now() - new Date(complaint.created_at).getTime();
  const frac = Math.min(1, elapsed / thresholdMs);
  const r = 16;
  const circ = 2 * Math.PI * r;
  const color = frac < 0.5 ? 'var(--green)' : frac < 0.85 ? 'var(--amber)' : 'var(--red)';
  const pct = Math.round((1 - frac) * 100);

  return (
    <div className="sla-ring-wrap">
      <svg width="40" height="40" viewBox="0 0 40 40">
        <circle className="sla-ring-bg" cx="20" cy="20" r={r} />
        <circle
          className="sla-ring-fg"
          cx="20"
          cy="20"
          r={r}
          stroke={color}
          strokeDasharray={circ}
          strokeDashoffset={circ * frac}
        />
      </svg>
      <div className="sla-ring-label" style={{ color }}>{pct}%</div>
    </div>
  );
}

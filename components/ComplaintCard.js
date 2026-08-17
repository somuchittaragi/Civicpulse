import Link from 'next/link';
import StatusBadge from './StatusBadge';
import SLARing from './SLARing';
import { CATEGORY_EMOJI } from '../lib/constants';
import { isFaultComplaint } from '../lib/fault';

function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function ComplaintCard({ complaint: c }) {
  return (
    <Link href={`/complaint/${c.id}`} className="complaint-card">
      <img className="card-thumb" src={c.photo_before_url} alt="" />
      <div className="card-body">
        <div className="card-top">
          <div>
            <div className="card-cat">{CATEGORY_EMOJI[c.category] || ''} {c.category}</div>
            <div className="card-id">{c.id.slice(0, 8).toUpperCase()}</div>
          </div>
          <StatusBadge status={c.status} />
        </div>
        <div className="card-meta">
          {c.department} · reported {timeAgo(c.created_at)} by {c.citizen_name}
          {c.assigned_contractor ? ` · ${c.assigned_contractor}` : ''}
        </div>
        {isFaultComplaint(c) && (
          <div style={{ fontSize: 10.5, color: 'var(--red)', fontWeight: 700, marginTop: 3 }}>
            ⚠ Past contractor&apos;s estimate
          </div>
        )}
      </div>
      <SLARing complaint={c} />
    </Link>
  );
}

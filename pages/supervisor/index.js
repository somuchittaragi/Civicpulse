import { useEffect, useState } from 'react';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import { supabase } from '../../lib/supabaseClient';
import { DEPARTMENTS } from '../../lib/constants';

function Overview() {
  const [complaints, setComplaints] = useState(null);

  useEffect(() => {
    let active = true;
    supabase.from('complaints').select('*').then(({ data }) => {
      if (active) setComplaints(data || []);
    });
    return () => { active = false; };
  }, []);

  if (complaints === null) return <div className="loading-wrap">Loading…</div>;

  const total = complaints.length;
  const completed = complaints.filter((c) => c.status === 'Completed').length;
  const escalated = complaints.filter((c) => c.status === 'Escalated').length;
  const active = complaints.filter((c) => ['Submitted', 'Accepted', 'InProgress'].includes(c.status)).length;
  const deptCounts = DEPARTMENTS.map((d) => ({ d, n: complaints.filter((c) => c.department === d).length }));
  const maxN = Math.max(1, ...deptCounts.map((x) => x.n));

  return (
    <>
      <h2 className="section-title">City Overview</h2>
      <p className="section-sub">Live, computed from every complaint filed so far.</p>
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-num">{total}</div><div className="stat-label">Total Filed</div></div>
        <div className="stat-card"><div className="stat-num">{active}</div><div className="stat-label">Active</div></div>
        <div className="stat-card"><div className="stat-num" style={{ color: 'var(--red)' }}>{escalated}</div><div className="stat-label">Escalated</div></div>
        <div className="stat-card"><div className="stat-num" style={{ color: 'var(--green)' }}>{completed}</div><div className="stat-label">Completed</div></div>
      </div>
      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--ink)', marginBottom: 10 }}>
        Load by department
      </h3>
      {deptCounts.map((x) => (
        <div className="dept-bar-row" key={x.d}>
          <div style={{ width: 150, color: 'var(--slate)' }}>{x.d}</div>
          <div className="dept-bar-track"><div className="dept-bar-fill" style={{ width: `${(x.n / maxN) * 100}%` }} /></div>
          <div style={{ width: 20, textAlign: 'right', fontWeight: 700, color: 'var(--ink)' }}>{x.n}</div>
        </div>
      ))}
    </>
  );
}

export default function Page() {
  return (
    <RequireRole role="supervisor">
      <AppLayout><Overview /></AppLayout>
    </RequireRole>
  );
}

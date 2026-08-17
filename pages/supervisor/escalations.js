import { useEffect, useState } from 'react';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import ComplaintCard from '../../components/ComplaintCard';
import { supabase } from '../../lib/supabaseClient';

function Escalations() {
  const [complaints, setComplaints] = useState(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('complaints')
      .select('*')
      .eq('status', 'Escalated')
      .order('escalated_at', { ascending: false })
      .then(({ data }) => { if (active) setComplaints(data || []); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <h2 className="section-title">Escalated</h2>
      <p className="section-sub">Unacknowledged past the SLA window — needs attention now.</p>
      {complaints === null ? (
        <div className="loading-wrap">Loading…</div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <div className="em-title">Nothing escalated</div>
          <div>All complaints are being handled within the SLA window.</div>
        </div>
      ) : (
        <div className="card-list">
          {complaints.map((c) => <ComplaintCard key={c.id} complaint={c} />)}
        </div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <RequireRole role="supervisor">
      <AppLayout><Escalations /></AppLayout>
    </RequireRole>
  );
}

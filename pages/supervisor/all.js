import { useEffect, useState } from 'react';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import ComplaintCard from '../../components/ComplaintCard';
import { supabase } from '../../lib/supabaseClient';

function AllComplaints() {
  const [complaints, setComplaints] = useState(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (active) setComplaints(data || []); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <h2 className="section-title">All Complaints</h2>
      <p className="section-sub">Full city-wide ledger, across every department.</p>
      {complaints === null ? (
        <div className="loading-wrap">Loading…</div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <div className="em-title">No complaints yet</div>
          <div>Nothing has been filed yet.</div>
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
      <AppLayout><AllComplaints /></AppLayout>
    </RequireRole>
  );
}

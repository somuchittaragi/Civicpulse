import { useEffect, useState } from 'react';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import ComplaintCard from '../../components/ComplaintCard';
import { supabase } from '../../lib/supabaseClient';

function MyReports() {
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
      <h2 className="section-title">My Reports</h2>
      <p className="section-sub">Everything you&apos;ve reported, with live status.</p>
      {complaints === null ? (
        <div className="loading-wrap">Loading…</div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <div className="em-title">No reports yet</div>
          <div>Tap the + button to report your first issue.</div>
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
    <RequireRole role="citizen">
      <AppLayout><MyReports /></AppLayout>
    </RequireRole>
  );
}

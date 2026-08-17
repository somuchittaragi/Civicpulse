import { useEffect, useState } from 'react';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import ComplaintCard from '../../components/ComplaintCard';
import { useAuth } from '../../lib/AuthContext';
import { supabase } from '../../lib/supabaseClient';

function DeptQueue() {
  const { profile } = useAuth();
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
      <h2 className="section-title">{profile.department}</h2>
      <p className="section-sub">Complaints routed to your department, live.</p>
      {complaints === null ? (
        <div className="loading-wrap">Loading…</div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <div className="em-title">Queue is empty</div>
          <div>Nothing assigned to your department right now.</div>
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
    <RequireRole role="dept">
      <AppLayout><DeptQueue /></AppLayout>
    </RequireRole>
  );
}

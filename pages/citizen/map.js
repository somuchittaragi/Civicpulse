import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import { supabase } from '../../lib/supabaseClient';

const MapView = dynamic(() => import('../../components/MapView'), { ssr: false });

function CitizenMap() {
  const [complaints, setComplaints] = useState(null);

  useEffect(() => {
    let active = true;
    supabase.from('complaints').select('*').then(({ data }) => {
      if (active) setComplaints(data || []);
    });
    return () => { active = false; };
  }, []);

  return (
    <>
      <h2 className="section-title">Map</h2>
      <p className="section-sub">Exact GPS location captured at the moment each photo was taken.</p>
      {complaints === null ? <div className="loading-wrap">Loading…</div> : <MapView complaints={complaints} />}
    </>
  );
}

export default function Page() {
  return (
    <RequireRole role="citizen">
      <AppLayout><CitizenMap /></AppLayout>
    </RequireRole>
  );
}

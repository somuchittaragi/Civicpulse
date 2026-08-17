import { useEffect, useState } from 'react';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import { supabase } from '../../lib/supabaseClient';
import { summarizeContractors } from '../../lib/fault';
import { toast } from '../../lib/toast';

function Contractors() {
  const [complaints, setComplaints] = useState(null);
  const [threshold, setThreshold] = useState(3);
  const [thresholdInput, setThresholdInput] = useState(3);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [{ data: complaintsData }, { data: configData }] = await Promise.all([
      supabase.from('complaints').select('*'),
      supabase.from('app_config').select('*').eq('key', 'fault_threshold').single(),
    ]);
    setComplaints(complaintsData || []);
    const t = configData ? Number(configData.value) : 3;
    setThreshold(t);
    setThresholdInput(t);
  }

  useEffect(() => { load(); }, []);

  async function saveThreshold() {
    const v = Number(thresholdInput);
    if (!v || v < 1) return;
    setSaving(true);
    const { error } = await supabase
      .from('app_config')
      .update({ value: String(v) })
      .eq('key', 'fault_threshold');
    setSaving(false);
    if (error) {
      toast('Could not update threshold: ' + error.message);
      return;
    }
    setThreshold(v);
    toast('Threshold updated to ' + v + ' faults');
  }

  if (complaints === null) return <div className="loading-wrap">Loading…</div>;

  const list = summarizeContractors(complaints);

  return (
    <>
      <h2 className="section-title">Contractor Accountability</h2>
      <p className="section-sub">
        A fault is logged when a contractor misses the completion estimate they committed to.
        Tracked separately per contractor, across every job and department.
      </p>

      <div style={{
        background: 'var(--surface)', border: '1px solid var(--slate-100)', borderRadius: 12,
        padding: 14, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
      }}>
        <div style={{ fontSize: 13, color: 'var(--slate)' }}>Strict action threshold (X faults):</div>
        <input
          type="number"
          min={1}
          className="text-input"
          style={{ width: 70, padding: 8 }}
          value={thresholdInput}
          onChange={(e) => setThresholdInput(e.target.value)}
        />
        <button className="btn btn-outline" onClick={saveThreshold} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <div className="em-title">No contractors assigned yet</div>
          <div>Contractors are recorded once a department accepts a complaint and names who&apos;s responsible.</div>
        </div>
      ) : (
        <div className="card-list">
          {list.map((x) => {
            const flagged = x.faults >= threshold;
            const tier = x.faults === 0
              ? { label: 'Good Standing', color: 'var(--green)', bg: 'var(--green-soft)' }
              : flagged
              ? { label: 'Strict Action Required', color: 'var(--red)', bg: 'var(--red-soft)' }
              : { label: 'Under Watch', color: '#8A6200', bg: 'var(--amber-soft)' };
            const pct = Math.min(100, Math.round((x.faults / threshold) * 100));

            return (
              <div
                key={x.name}
                className="complaint-card"
                style={{ cursor: 'default', flexDirection: 'column', alignItems: 'stretch', ...(flagged ? { borderColor: 'var(--red)' } : {}) }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div className="card-cat">{x.name}</div>
                    <div className="card-meta">{[...x.depts].join(', ')} · {x.jobs} job{x.jobs === 1 ? '' : 's'} handled</div>
                  </div>
                  <span className="badge" style={{ background: tier.bg, color: tier.color }}>{tier.label}</span>
                </div>
                <div style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--slate)', marginBottom: 4 }}>
                    <span>{x.faults} of {threshold} faults</span><span>{pct}%</span>
                  </div>
                  <div className="dept-bar-track">
                    <div className="dept-bar-fill" style={{ width: `${pct}%`, background: flagged ? 'var(--red)' : x.faults > 0 ? 'var(--amber)' : 'var(--green)' }} />
                  </div>
                </div>
                {flagged && (
                  <div style={{ marginTop: 10, fontSize: 12, color: 'var(--red)', background: 'var(--red-soft)', padding: '8px 10px', borderRadius: 8 }}>
                    ⚠ Flagged for supervisor review — pattern of missed deadlines across {x.faults} separate jobs.
                  </div>
                )}
                {x.faultJobs.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {x.faultJobs.map((fc) => (
                      <a
                        key={fc.id}
                        href={`/complaint/${fc.id}`}
                        className="card-id"
                        style={{ background: 'var(--paper)', padding: '3px 8px', borderRadius: 6 }}
                      >
                        {fc.id.slice(0, 8).toUpperCase()}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <RequireRole role="supervisor">
      <AppLayout><Contractors /></AppLayout>
    </RequireRole>
  );
}

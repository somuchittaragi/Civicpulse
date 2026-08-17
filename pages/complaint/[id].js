import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import Modal from '../../components/Modal';
import CameraCapture from '../../components/CameraCapture';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../lib/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import { toast } from '../../lib/toast';
import { CATEGORY_EMOJI } from '../../lib/constants';
import { isFaultComplaint } from '../../lib/fault';

const MapView = dynamic(() => import('../../components/MapView'), { ssr: false });

function ComplaintDetail() {
  const { profile, session } = useAuth();
  const router = useRouter();
  const { id } = router.query;

  const [complaint, setComplaint] = useState(undefined); // undefined = loading, null = not found
  const [modal, setModal] = useState(null); // 'accept' | 'startWork' | 'complete' | null
  const [contractorInput, setContractorInput] = useState('');
  const [knownContractors, setKnownContractors] = useState([]);
  const [workReason, setWorkReason] = useState('');
  const [estValue, setEstValue] = useState('');
  const [estUnit, setEstUnit] = useState('hours');
  const [saving, setSaving] = useState(false);

  async function load() {
    if (!id) return;
    const { data } = await supabase.from('complaints').select('*').eq('id', id).single();
    setComplaint(data || null);
  }

  useEffect(() => { load(); }, [id]);

  async function openAcceptModal() {
    const { data } = await supabase
      .from('complaints')
      .select('assigned_contractor')
      .not('assigned_contractor', 'is', null);
    setKnownContractors([...new Set((data || []).map((c) => c.assigned_contractor))]);
    setModal('accept');
  }

  async function acceptComplaint() {
    if (!contractorInput.trim()) { toast('Please name the contractor responsible'); return; }
    setSaving(true);
    const { error } = await supabase
      .from('complaints')
      .update({
        status: 'Accepted',
        accepted_at: new Date().toISOString(),
        accepted_by: profile.full_name,
        assigned_contractor: contractorInput.trim(),
      })
      .eq('id', id);
    setSaving(false);
    if (error) { toast('Could not accept: ' + error.message); return; }
    toast('Complaint accepted — assigned to ' + contractorInput.trim());
    setModal(null);
    setContractorInput('');
    load();
  }

  async function startWork() {
    if (!workReason.trim() || !estValue) { toast('Please fill in reason and estimate'); return; }
    setSaving(true);
    const { error } = await supabase
      .from('complaints')
      .update({
        status: 'InProgress',
        work_started_at: new Date().toISOString(),
        work_reason: workReason.trim(),
        estimate_value: Number(estValue),
        estimate_unit: estUnit,
      })
      .eq('id', id);
    setSaving(false);
    if (error) { toast('Could not start work: ' + error.message); return; }
    toast('Work started — citizen can now see progress.');
    setModal(null);
    setWorkReason(''); setEstValue('');
    load();
  }

  async function completeWork(blob) {
    setSaving(true);
    const path = `${session.user.id}/${Date.now()}-after.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('complaint-photos')
      .upload(path, blob, { contentType: 'image/jpeg' });
    if (uploadError) {
      setSaving(false);
      toast('Photo upload failed: ' + uploadError.message);
      return;
    }
    const { data: urlData } = supabase.storage.from('complaint-photos').getPublicUrl(path);
    const { error } = await supabase
      .from('complaints')
      .update({
        status: 'Completed',
        completed_at: new Date().toISOString(),
        completed_by: profile.full_name,
        photo_after_url: urlData.publicUrl,
      })
      .eq('id', id);
    setSaving(false);
    if (error) { toast('Could not mark complete: ' + error.message); return; }
    toast('Marked complete — before/after now visible to the citizen.');
    setModal(null);
    load();
  }

  if (complaint === undefined) return <div className="loading-wrap">Loading…</div>;
  if (complaint === null) {
    return (
      <div className="empty-state">
        <div className="em-title">Complaint not found</div>
        <div>It may not exist, or you may not have permission to view it.</div>
      </div>
    );
  }

  const c = complaint;
  const canAct = profile.role === 'dept' && c.department === profile.department;
  const fault = isFaultComplaint(c);

  return (
    <>
      <div className="modal-head" style={{ marginBottom: 4 }}>
        <div className="modal-title">{CATEGORY_EMOJI[c.category]} {c.category}</div>
      </div>
      <StatusBadge status={c.status} />
      <span className="card-id" style={{ marginLeft: 6 }}>{c.id.slice(0, 8).toUpperCase()}</span>

      <div className={`detail-photos ${c.photo_after_url ? '' : 'single'}`}>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.photo_before_url} alt="Reported condition" />
          <div className="photo-cap">Reported condition</div>
        </div>
        {c.photo_after_url && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.photo_after_url} alt="After repair" />
            <div className="photo-cap">After repair</div>
          </div>
        )}
      </div>

      {c.description && <p style={{ fontSize: 13.5, color: 'var(--text)' }}>{c.description}</p>}

      <dl className="kv-grid">
        <dt>Reported by</dt><dd>{c.citizen_name}</dd>
        <dt>Routed to</dt><dd>{c.department}</dd>
        {c.assigned_contractor && (<><dt>Contractor</dt><dd>{c.assigned_contractor}</dd></>)}
        <dt>Location</dt><dd>{c.lat.toFixed(5)}, {c.lng.toFixed(5)}</dd>
      </dl>

      {fault && (
        <div style={{ fontSize: 12, color: 'var(--red)', background: 'var(--red-soft)', padding: '8px 10px', borderRadius: 8, marginTop: 8 }}>
          ⚠ Past the contractor&apos;s own estimate — logged as a fault against {c.assigned_contractor}.
        </div>
      )}

      <MapView complaints={[c]} className="detail-map" zoom={16} interactive={false} />

      <div className="timeline">
        <div className="tl-item">
          <div className="tl-title">Reported</div>
          <div className="tl-meta">{new Date(c.created_at).toLocaleString()}</div>
          <div className="tl-body">Filed by {c.citizen_name}, auto-routed to {c.department}.</div>
        </div>
        {c.escalated_at && (
          <div className="tl-item">
            <div className="tl-title" style={{ color: 'var(--red)' }}>Escalated to Supervisor</div>
            <div className="tl-meta">{new Date(c.escalated_at).toLocaleString()}</div>
            <div className="tl-body">No department response within the SLA window.</div>
          </div>
        )}
        {c.accepted_at && (
          <div className="tl-item">
            <div className="tl-title">Accepted</div>
            <div className="tl-meta">{new Date(c.accepted_at).toLocaleString()}</div>
            <div className="tl-body">Acknowledged by {c.accepted_by}.</div>
          </div>
        )}
        {c.work_started_at && (
          <div className="tl-item">
            <div className="tl-title">Work Started</div>
            <div className="tl-meta">{new Date(c.work_started_at).toLocaleString()}</div>
            <div className="tl-body">{c.work_reason}<br />Estimated: {c.estimate_value} {c.estimate_unit}</div>
          </div>
        )}
        {c.completed_at && (
          <div className="tl-item">
            <div className="tl-title" style={{ color: 'var(--green)' }}>Completed</div>
            <div className="tl-meta">{new Date(c.completed_at).toLocaleString()}</div>
            <div className="tl-body">Verified with after-photo, same location.</div>
          </div>
        )}
      </div>

      {canAct && (c.status === 'Submitted' || c.status === 'Escalated') && (
        <button className="btn btn-ink btn-block" style={{ marginTop: 16 }} onClick={openAcceptModal}>
          Accept Complaint
        </button>
      )}
      {canAct && c.status === 'Accepted' && (
        <button className="btn btn-ink btn-block" style={{ marginTop: 16 }} onClick={() => setModal('startWork')}>
          Start Work
        </button>
      )}
      {canAct && c.status === 'InProgress' && (
        <button className="btn btn-ink btn-block" style={{ marginTop: 16 }} onClick={() => setModal('complete')}>
          Mark Complete (upload after-photo)
        </button>
      )}

      {modal === 'accept' && (
        <Modal title="Accept Complaint" onClose={() => setModal(null)}>
          <p style={{ fontSize: 13, color: 'var(--slate)' }}>
            Acknowledging stops the escalation clock and confirms your department is taking ownership.
          </p>
          <label className="field-label">Contractor / vendor responsible for this repair</label>
          <input
            className="text-input"
            list="contractor-list"
            placeholder="e.g. R.K. Constructions"
            value={contractorInput}
            onChange={(e) => setContractorInput(e.target.value)}
          />
          <datalist id="contractor-list">
            {knownContractors.map((n) => <option key={n} value={n} />)}
          </datalist>
          <div style={{ fontSize: 11.5, color: 'var(--slate)', marginTop: 6 }}>
            Tracked separately per contractor so repeat missed deadlines are visible to supervisors,
            regardless of which job or department.
          </div>
          <button className="btn btn-ink btn-block" style={{ marginTop: 16 }} onClick={acceptComplaint} disabled={saving}>
            {saving ? 'Saving…' : 'Confirm Acceptance'}
          </button>
        </Modal>
      )}

      {modal === 'startWork' && (
        <Modal title="Start Work" onClose={() => setModal(null)}>
          <label className="field-label">Reason / plan of action</label>
          <textarea
            className="text-input"
            placeholder="e.g. Excavation required to reach the leaking pipe before resurfacing."
            value={workReason}
            onChange={(e) => setWorkReason(e.target.value)}
          />
          <label className="field-label">Estimated time to completion</label>
          <div className="est-row">
            <input
              className="text-input"
              type="number"
              min={1}
              placeholder="e.g. 3"
              value={estValue}
              onChange={(e) => setEstValue(e.target.value)}
            />
            <select value={estUnit} onChange={(e) => setEstUnit(e.target.value)}>
              <option value="hours">hours</option>
              <option value="days">days</option>
            </select>
          </div>
          <button className="btn btn-ink btn-block" style={{ marginTop: 16 }} onClick={startWork} disabled={saving}>
            {saving ? 'Saving…' : "Confirm & Start Work"}
          </button>
        </Modal>
      )}

      {modal === 'complete' && (
        <CameraCapture
          title="Capture completed repair"
          onCapture={(blob) => completeWork(blob)}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}

export default function Page() {
  return (
    <RequireRole>
      <AppLayout><ComplaintDetail /></AppLayout>
    </RequireRole>
  );
}

import { useState } from 'react';
import { useRouter } from 'next/router';
import RequireRole from '../../components/RequireRole';
import AppLayout from '../../components/AppLayout';
import Modal from '../../components/Modal';
import CameraCapture from '../../components/CameraCapture';
import { useAuth } from '../../lib/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import { toast } from '../../lib/toast';
import { CATEGORY_DEPT, CATEGORY_EMOJI } from '../../lib/constants';

function ReportFlow() {
  const { profile, session } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState('category'); // category -> camera -> description
  const [category, setCategory] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [coords, setCoords] = useState(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleCapture(blob, gps) {
    setSubmitting(true);
    const path = `${session.user.id}/${Date.now()}-before.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('complaint-photos')
      .upload(path, blob, { contentType: 'image/jpeg' });

    setSubmitting(false);
    if (uploadError) {
      toast('Photo upload failed: ' + uploadError.message);
      return;
    }
    const { data } = supabase.storage.from('complaint-photos').getPublicUrl(path);
    setPhotoUrl(data.publicUrl);
    setCoords(gps);
    setStep('description');
  }

  async function handleSubmit() {
    if (!coords) {
      toast('Location was not captured — please retake the photo with GPS enabled.');
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase
      .from('complaints')
      .insert({
        citizen_id: session.user.id,
        citizen_name: profile.full_name,
        category,
        description: description.trim() || null,
        photo_before_url: photoUrl,
        lat: coords.lat,
        lng: coords.lng,
        department: CATEGORY_DEPT[category],
      })
      .select()
      .single();

    setSubmitting(false);
    if (error) {
      toast('Could not submit report: ' + error.message);
      return;
    }
    toast('Report submitted — tracking ID ' + data.id.slice(0, 8).toUpperCase());
    router.push('/citizen');
  }

  if (step === 'category') {
    return (
      <Modal title="What's the issue?" onClose={() => router.push('/citizen')}>
        <div className="cat-grid">
          {Object.keys(CATEGORY_DEPT).map((cat) => (
            <div
              key={cat}
              className={`cat-opt ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              <span className="cat-emoji">{CATEGORY_EMOJI[cat]}</span>
              <span className="cat-label">{cat}</span>
            </div>
          ))}
        </div>
        <button
          className="btn btn-ink btn-block"
          style={{ marginTop: 16 }}
          disabled={!category}
          onClick={() => setStep('camera')}
        >
          Continue to Camera
        </button>
      </Modal>
    );
  }

  if (step === 'camera') {
    return (
      <CameraCapture
        title="Capture the issue"
        onCapture={handleCapture}
        onClose={() => setStep('category')}
      />
    );
  }

  return (
    <Modal title="Add details" onClose={() => router.push('/citizen')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl} alt="Captured issue" style={{ width: '100%', borderRadius: 12, marginBottom: 12 }} />
      <label className="field-label">Anything the department should know? (optional)</label>
      <textarea
        className="text-input"
        placeholder="e.g. Right outside the bus stop, gets worse after rain."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div style={{ fontSize: 12, color: 'var(--slate)', marginTop: 10 }}>
        Will be routed to: <b style={{ color: 'var(--ink)' }}>{CATEGORY_DEPT[category]}</b>
      </div>
      <button
        className="btn btn-ink btn-block"
        style={{ marginTop: 16 }}
        disabled={submitting}
        onClick={handleSubmit}
      >
        {submitting ? 'Submitting…' : 'Submit Report'}
      </button>
    </Modal>
  );
}

export default function Page() {
  return (
    <RequireRole role="citizen">
      <AppLayout><ReportFlow /></AppLayout>
    </RequireRole>
  );
}

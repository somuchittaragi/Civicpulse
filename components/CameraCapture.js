import { useEffect, useRef, useState } from 'react';
import Modal from './Modal';

// Captures a photo directly from the device camera and burns the GPS
// coordinates + timestamp into the image itself, so the proof of location
// travels with the file rather than depending on a separate GPS app.
export default function CameraCapture({ title, onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [coords, setCoords] = useState(null);
  const [gpsError, setGpsError] = useState(false);
  const [camError, setCamError] = useState(false);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setGpsError(true),
      { enableHighAccuracy: true, timeout: 10000 }
    );

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setCamError(true));

    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function handleShutter() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    const targetW = 640;
    const scale = targetW / video.videoWidth;
    canvas.width = targetW;
    canvas.height = video.videoHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const barH = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, canvas.height - barH, canvas.width, barH);
    ctx.fillStyle = '#fff';
    ctx.font = '11px monospace';
    const coordText = coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : 'GPS unavailable';
    ctx.fillText(`${coordText}  ·  ${new Date().toLocaleString()}`, 8, canvas.height - 14);

    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());

    canvas.toBlob(
      (blob) => onCapture(blob, coords),
      'image/jpeg',
      0.75
    );
  }

  return (
    <Modal title={title} onClose={onClose}>
      <div className="camera-box">
        {camError ? (
          <div style={{ color: '#fff', padding: 30, textAlign: 'center', fontSize: 13 }}>
            Camera access was blocked or unavailable in this browser. Please allow camera
            permissions and try again.
          </div>
        ) : (
          <video ref={videoRef} autoPlay playsInline muted />
        )}
        <div className="gps-pill">
          <span className={`dot ${coords ? '' : 'pending'}`} />
          {coords
            ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} · ${new Date().toLocaleString()}`
            : gpsError
            ? 'Location unavailable — enable GPS permissions'
            : 'Locating GPS…'}
        </div>
      </div>
      <div className="shutter-row">
        <button className="shutter-btn" onClick={handleShutter} disabled={camError} />
      </div>
      <p style={{ fontSize: 11.5, color: 'var(--slate)', textAlign: 'center', marginTop: 10 }}>
        Photo is taken directly in-app with the device camera. Location is embedded
        automatically — no external GPS app needed.
      </p>
    </Modal>
  );
}

import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import Link from 'next/link';
import { CATEGORY_EMOJI } from '../lib/constants';

const STATUS_DOT = {
  Submitted: '#E0A106',
  Escalated: '#D64545',
  Accepted: '#2A4A9C',
  InProgress: '#E0A106',
  Completed: '#2F9E44',
};

export default function MapView({ complaints, className = 'map-view', zoom = 13, interactive = true }) {
  const withGps = complaints.filter((c) => c.lat && c.lng);
  const center = withGps.length ? [withGps[0].lat, withGps[0].lng] : [20.5937, 78.9629];
  const initialZoom = withGps.length ? zoom : 4.5;

  return (
    <div className={className}>
      <MapContainer
        center={center}
        zoom={initialZoom}
        style={{ height: '100%', width: '100%' }}
        zoomControl={interactive}
        dragging={interactive}
        scrollWheelZoom={interactive}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        {withGps.map((c) => (
          <CircleMarker
            key={c.id}
            center={[c.lat, c.lng]}
            radius={9}
            pathOptions={{ color: '#fff', weight: 2, fillColor: STATUS_DOT[c.status] || '#999', fillOpacity: 1 }}
          >
            {interactive && (
              <Popup>
                <b>{CATEGORY_EMOJI[c.category]} {c.category}</b><br />
                {c.status}<br />
                <Link href={`/complaint/${c.id}`}>View details</Link>
              </Popup>
            )}
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

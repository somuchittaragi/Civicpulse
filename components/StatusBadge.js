import { STATUS_LABEL, STATUS_COLOR } from '../lib/constants';

export default function StatusBadge({ status }) {
  const color = STATUS_COLOR[status] || STATUS_COLOR.Submitted;
  return (
    <span className="badge" style={{ background: color.bg, color: color.fg }}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

import { Camera, Clock3, MapPin } from 'lucide-react';
import { REPORT_STATUSES } from '@clearpath/shared';
import { categoryLabel, relativeTime, statusLabel } from '../lib/format';
import { googleMapsUrl } from '../lib/geo';
import type { Report } from '../types';
import { Badge, StatusPill } from './ui';

export function ReportCard({
  report,
  canManage,
  onStatusChange,
  busy
}: {
  report: Report;
  canManage?: boolean;
  onStatusChange?: (status: string) => void;
  busy?: boolean;
}) {
  const coords = report.location?.coordinates;
  return (
    <article className="report-card">
      <div className="report-card-head">
        <div>
          <Badge tone="teal">{categoryLabel(report.category)}</Badge>
          <StatusPill status={report.status} />
        </div>
        <span className="muted small"><Clock3 size={13} /> {relativeTime(report.createdAt)}</span>
      </div>
      <p className="report-description">{report.description}</p>
      <div className="report-meta">
        {(report.location?.address || coords) && (
          <span>
            <MapPin size={15} />
            {report.location?.address || `${coords?.lat.toFixed(4)}, ${coords?.lng.toFixed(4)}`}
          </span>
        )}
        {report.photoUrl && (
          <a href={report.photoUrl} target="_blank" rel="noreferrer" aria-label="View attached photo">
            <Camera size={15} /> Photo
          </a>
        )}
      </div>
      {coords && (
        <a className="text-link" href={googleMapsUrl(coords)} target="_blank" rel="noreferrer">View location in Google Maps</a>
      )}
      {canManage && (
        <div className="status-actions">
          <span className="muted small">Update status:</span>
          {REPORT_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              className={`chip-button ${report.status === status ? 'selected' : ''}`}
              aria-pressed={report.status === status}
              disabled={busy || report.status === status}
              onClick={() => onStatusChange?.(status)}
            >
              {statusLabel(status)}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

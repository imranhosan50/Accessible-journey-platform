import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, Clock3, MapPin, ShieldCheck } from 'lucide-react';
import { MapPanel } from '../components/MapPanel';
import { Alert, Badge, Card, SectionHeader, StatePanel, StatusPill } from '../components/ui';
import { api } from '../lib/api';
import { categoryLabel, relativeTime } from '../lib/format';
import type { Report } from '../types';

export function ReportDetailPage() {
  const { id = '' } = useParams();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api.report(id)
      .then((result) => { if (active) setReport(result.report); })
      .catch((caught: Error) => { if (active) setError(caught.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <StatePanel kind="loading" title="Loading report" description="Reading the selected condition report." />;

  if (error || !report) {
    return (
      <Card>
        <StatePanel
          kind="error"
          title="Report could not be shown"
          description={error || 'That report does not exist.'}
          action={<Link className="btn btn-primary btn-sm" to="/conditions">Back to road conditions</Link>}
        />
      </Card>
    );
  }

  const point = report.location?.coordinates;

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Report detail</Badge>
        <h1>{categoryLabel(report.category)}</h1>
        <p>A single community report. Its status describes review state, not a guarantee about the whole route.</p>
      </div>

      <Link className="text-link" to="/conditions"><ArrowLeft size={15} /> Back to all reports</Link>

      {report.status !== 'verified' && (
        <Alert tone="warning" title="Not verified">
          This report is {report.status}. Treat it as a prompt to check conditions locally; it is not confirmation of a hazard or a safe path.
        </Alert>
      )}

      <div className="grid grid-main">
        <div className="stack">
          <Card>
            <SectionHeader eyebrow="Observed condition" title="What was reported" />
            <div className="row" style={{ marginBottom: 14 }}>
              <Badge tone="teal">{categoryLabel(report.category)}</Badge>
              <StatusPill status={report.status} />
              <span className="muted small"><Clock3 size={13} /> {relativeTime(report.createdAt)}</span>
            </div>
            <p>{report.description}</p>
            <div className="divider" />
            <div className="list">
              <div className="list-item"><div><strong>Report ID</strong><p>{report.id}</p></div></div>
              <div className="list-item"><div><strong>Reported at</strong><p>{new Date(report.reportedAt).toLocaleString()}</p></div></div>
              <div className="list-item"><div><strong>Submitted by</strong><p>{report.reporterType === 'user' ? 'A signed-in user' : 'A guest'}</p></div></div>
            </div>
          </Card>

          <Card>
            <SectionHeader eyebrow="Location" title="Where it was observed" />
            <p>
              <MapPin size={15} /> {report.location?.address || (point ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}` : 'No location was supplied.')}
            </p>
          </Card>

          {report.photoUrl && (
            <Card>
              <SectionHeader eyebrow="Evidence" title="Attached photo" />
              <a href={report.photoUrl} target="_blank" rel="noreferrer" className="text-link">
                <Camera size={15} /> Open the submitted photo
              </a>
            </Card>
          )}
        </div>

        <div className="stack">
          <Card>
            <div className="card-head"><h3>Report location</h3><Badge tone="neutral">{point ? 'Coordinates supplied' : 'No coordinates'}</Badge></div>
            <MapPanel reports={[report]} height={360} />
          </Card>
          <Card>
            <SectionHeader eyebrow="Safety" title="How to use this" />
            <ul>
              <li>Compare this report with current weather and other recent reports.</li>
              <li>Check whether a moderator has verified the condition.</li>
              <li>Confirm access needs such as ramp width and path surface for your own device.</li>
            </ul>
            <p className="muted small" style={{ marginTop: 14 }}><ShieldCheck size={14} /> Your own observation remains essential.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

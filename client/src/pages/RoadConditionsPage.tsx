import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, RefreshCw } from 'lucide-react';
import { REPORT_CATEGORIES, REPORT_CATEGORY_LABELS, REPORT_STATUSES, REPORT_STATUS_LABELS } from '@clearpath/shared';
import { MapPanel } from '../components/MapPanel';
import { ReportCard } from '../components/ReportCard';
import { Badge, Card, SectionHeader, StatePanel } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { Report } from '../types';

export function RoadConditionsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.reports({ status: status || undefined, category: category || undefined, limit: 100 });
      setReports(result.reports);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Reports could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [status, category]);

  const changeStatus = async (id: string, nextStatus: string) => {
    setBusyId(id);
    try {
      await api.updateReportStatus(id, nextStatus);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Status could not be updated.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Road conditions</Badge>
        <h1>Community condition reports</h1>
        <p>Reports remain unverified until a moderator reviews them. A pending report is a warning to check, not a confirmed fact.</p>
      </div>

      <Card>
        <div className="row">
          <span className="muted small"><Filter size={15} /> Filter reports</span>
          <select className="select" style={{ width: 'auto', minWidth: 180 }} value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {REPORT_STATUSES.map((item) => <option key={item} value={item}>{REPORT_STATUS_LABELS[item]}</option>)}
          </select>
          <select className="select" style={{ width: 'auto', minWidth: 210 }} value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {REPORT_CATEGORIES.map((item) => <option key={item} value={item}>{REPORT_CATEGORY_LABELS[item]}</option>)}
          </select>
          <button className="btn btn-outline btn-sm" onClick={() => void load()} disabled={loading}><RefreshCw size={15} /> Refresh</button>
          <Link className="btn btn-primary btn-sm" to="/report">Report a problem</Link>
        </div>
      </Card>

      {user?.role !== 'moderator' && (
        <Card className="card-flat">
          <p className="muted small">Status changes are available to moderators only. Sign in with a moderator account to verify or resolve reports.</p>
        </Card>
      )}

      {error && <StatePanel kind="error" title="Reports could not be loaded" description={error} />}

      <div className="grid grid-main">
        <div>
          <SectionHeader title={`${reports.length} report${reports.length === 1 ? '' : 's'}`} description="Sorted by most recently submitted." />
          {loading ? (
            <StatePanel kind="loading" title="Loading reports" description="Reading stored condition reports." />
          ) : reports.length === 0 ? (
            <StatePanel
              kind="empty"
              title="No matching reports"
              description="Try changing the filters, or report a problem you have found."
              action={<Link className="btn btn-primary btn-sm" to="/report">Create a report</Link>}
            />
          ) : (
            <div className="list">
              {reports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  canManage={user?.role === 'moderator'}
                  busy={busyId === report.id}
                  onStatusChange={(nextStatus) => void changeStatus(report.id, nextStatus)}
                />
              ))}
            </div>
          )}
        </div>

        <Card>
          <div className="card-head"><h3>Report locations</h3><Badge tone="neutral">Any coordinates</Badge></div>
          <MapPanel reports={reports} height={420} />
          <p className="muted small" style={{ marginTop: 10 }}>Markers show report locations only where coordinates were supplied. Marker colours are not used to imply verification.</p>
        </Card>
      </div>
    </div>
  );
}

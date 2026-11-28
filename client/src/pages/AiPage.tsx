import { useEffect, useState } from 'react';
import { Camera, Cpu, RefreshCw, ScanSearch, ShieldCheck, UploadCloud } from 'lucide-react';
import { Alert, Badge, Card, SectionHeader, StatePanel } from '../components/ui';
import { api } from '../lib/api';

type Detection = { label: string; category: string; confidence: number | null };

const formatConfidence = (value: number | null) => {
  if (value === null || !Number.isFinite(value)) return 'Confidence unavailable';
  const percent = value <= 1 ? value * 100 : value;
  return `${Math.round(Math.max(0, Math.min(100, percent)))}% confidence`;
};

export function AiPage() {
  const [status, setStatus] = useState<{ configured: boolean; status: string; note: string } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [image, setImage] = useState<{ name: string; mimeType: string; data: string } | null>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [resultStatus, setResultStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshStatus = () => {
    setStatusLoading(true);
    api.aiStatus()
      .then((result) => {
        setStatus(result);
        setError(null);
      })
      .catch((caught: Error) => setError(caught.message))
      .finally(() => setStatusLoading(false));
  };

  useEffect(refreshStatus, []);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Images must be smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImage({ name: file.name, mimeType: file.type, data: dataUrl.split(',')[1] || '' });
      setPreview(dataUrl);
      setDetections([]);
      setResultStatus(null);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const analyze = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    try {
      const result = await api.analyzeImage(image);
      setResultStatus(result.status);
      setDetections(result.detections);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">AI road detection</Badge>
        <h1>Image analysis integration</h1>
        <p>This section provides the upload interface and provider contract for future road-image analysis. No claim is made that image understanding works until a real model is connected and tested.</p>
      </div>

      <Alert tone="warning" title={status?.configured ? 'Adapter configured — human review still required' : 'No analysis model is connected'}>
        {status?.note || 'Checking integration status…'} Output must never be treated as a safety verification or used to control a wheelchair.
      </Alert>

      <div className="grid grid-main">
        <Card>
          <SectionHeader eyebrow="Image input" title="Upload a road image" description="The image stays in memory for the request unless a configured provider is used." />
          <div className="upload-zone">
            <UploadCloud size={24} aria-hidden="true" />
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => handleFile(event.target.files?.[0])} aria-label="Upload a road image for analysis" />
          </div>
          {preview && (
            <div className="photo-preview" style={{ maxWidth: '100%' }}>
              <img src={preview} alt="Preview of the road image selected for analysis" />
            </div>
          )}
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn btn-primary" onClick={() => void analyze()} disabled={!image || loading || !status?.configured}>
              {loading ? 'Analysing…' : <><ScanSearch size={17} /> Analyse image</>}
            </button>
            <button className="btn btn-outline btn-sm" onClick={refreshStatus} disabled={statusLoading}><RefreshCw size={15} /> {statusLoading ? 'Checking…' : 'Refresh status'}</button>
          </div>
          {!status?.configured && (
            <p className="muted small" style={{ marginTop: 12 }}>Analysis is disabled until <code>AI_API_URL</code> and <code>AI_PROVIDER</code> are configured with a tested provider.</p>
          )}
          {error && <Alert tone="danger" title="Analysis error">{error}</Alert>}
        </Card>

        <div className="stack">
          <Card>
            <SectionHeader eyebrow="Results" title="Detected observations" />
            {!resultStatus ? (
              <StatePanel kind="empty" title="No analysis has been run" description="Results appear here only after a configured provider returns a tested response." />
            ) : resultStatus === 'not_configured' ? (
              <StatePanel kind="info" title="Analysis service not connected" description="Set up the provider before relying on this feature." />
            ) : detections.length === 0 ? (
              <StatePanel kind="empty" title="No observations returned" description="An empty result is not proof that a road is clear." />
            ) : (
              <div className="list">
                {detections.map((item, index) => (
                  <div className="list-item" key={index}>
                    <div><strong>{item.label}</strong><p>{item.category} · {formatConfidence(item.confidence)}</p></div>
                    <Badge tone="amber">Review</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <SectionHeader eyebrow="Safety boundary" title="What this feature will not do" />
            <ul>
              <li>Declare a route safe or wheelchair accessible.</li>
              <li>Control a wheelchair or issue movement commands.</li>
              <li>Replace a qualified inspection or personal judgement.</li>
            </ul>
            <p className="muted small" style={{ marginTop: 14 }}><ShieldCheck size={14} /> Every result is labelled for human review.</p>
          </Card>
        </div>
      </div>

      <Card>
        <SectionHeader eyebrow="Integration architecture" title="Provider contract" description="A provider can be connected without changing the interface." />
        <div className="grid grid-3">
          <div className="list-item"><div><strong><Cpu size={15} /> Adapter</strong><p>POST image data to AI_API_URL with a bearer key. Expected response: detections with label, category and confidence.</p></div></div>
          <div className="list-item"><div><strong><Camera size={15} /> Input</strong><p>Validated JPEG, PNG or WebP image up to 5 MB. Files are not persisted by the default adapter.</p></div></div>
          <div className="list-item"><div><strong><ShieldCheck size={15} /> Review</strong><p>Outputs are advisory only and require moderator or user confirmation before influencing travel decisions.</p></div></div>
        </div>
      </Card>
    </div>
  );
}

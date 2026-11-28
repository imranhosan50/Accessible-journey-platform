import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CheckCircle2, FilePlus2, LocateFixed, MapPin, X } from 'lucide-react';
import { REPORT_CATEGORIES, REPORT_CATEGORY_LABELS } from '@clearpath/shared';
import { Alert, Badge, Card, Field, SectionHeader, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { api } from '../lib/api';
import { localDateTimeValue } from '../lib/format';
import type { Report } from '../types';

type PhotoPayload = { name: string; mimeType: string; data: string };

export function ReportPage() {
  const geo = useGeolocation();
  const { notify } = useApp();
  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [reportedAt, setReportedAt] = useState(localDateTimeValue());
  const [photo, setPhoto] = useState<PhotoPayload | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Report | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const clearFileInput = () => {
    if (fileRef.current) fileRef.current.value = '';
  };

  const handlePhoto = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhoto(null);
      setPreview(null);
      clearFileInput();
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhoto(null);
      setPreview(null);
      clearFileInput();
      setError('Photos must be smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setPhoto({ name: file.name, mimeType: file.type, data: result.split(',')[1] || '' });
      setPreview(URL.createObjectURL(file));
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (description.trim().length < 10) {
      setError('Please describe the problem in at least 10 characters.');
      return;
    }
    if (!geo.position && address.trim().length < 3) {
      setError('Use the location button or enter a location address.');
      return;
    }
    setLoading(true);
    try {
      const result = await api.createReport({
        category,
        description: description.trim(),
        address: address.trim(),
        latitude: geo.position?.lat,
        longitude: geo.position?.lng,
        reportedAt: new Date(reportedAt).toISOString(),
        ...(photo ? { photo } : {})
      });
      setCreated(result.report);
      setDescription('');
      setAddress('');
      setPhoto(null);
      setPreview(null);
      clearFileInput();
      notify('Report submitted. It is pending review and is not yet verified.', 'success');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Report could not be submitted.');
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <Card>
        <StatePanel
          kind="success"
          title="Report received"
          description={`Your report (${created.id}) is saved with status: pending. It will not be treated as verified until a moderator reviews it.`}
          action={
            <div className="row">
              <Link className="btn btn-primary btn-sm" to="/conditions">View road conditions</Link>
              <button className="btn btn-outline btn-sm" onClick={() => setCreated(null)}>Submit another report</button>
            </div>
          }
        />
      </Card>
    );
  }

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Report a problem</Badge>
        <h1>Help others travel with awareness</h1>
        <p>Your report contributes to community awareness. It is stored as pending until reviewed — ClearPath never presents an unverified report as a confirmed hazard.</p>
      </div>

      <Alert tone="info" title="Before you submit">
        Only report what you directly observed. Include enough detail for a reviewer to understand the barrier. Do not photograph people without consent.
      </Alert>

      <div className="grid grid-main">
        <Card>
          <SectionHeader eyebrow="Report form" title="Describe the barrier" description="Fields marked with an asterisk are required." />
          <form onSubmit={submit}>
            <Field label="Problem category" required>
              <select className="select" value={category} onChange={(event) => setCategory(event.target.value)}>
                {REPORT_CATEGORIES.map((item) => <option key={item} value={item}>{REPORT_CATEGORY_LABELS[item]}</option>)}
              </select>
            </Field>
            <Field label="Description" required hint="What did you see, and how does it affect passage?">
              <textarea className="textarea" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="e.g. The pavement is broken for about 20 metres near the bus stop, with an uneven edge." />
            </Field>
            <Field label="Location address" hint="Use this if you cannot share GPS, or to describe the exact spot.">
              <input className="input" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, landmark or nearby address" />
            </Field>
            <Field label="Date and time" required>
              <input className="input" type="datetime-local" value={reportedAt} onChange={(event) => setReportedAt(event.target.value)} />
            </Field>

            <div className="divider" />

            <Field label="GPS location" hint="Optional. Shared only when you explicitly allow browser location access.">
              <div className="row">
                <button className="btn btn-outline btn-sm" type="button" onClick={geo.request} disabled={geo.status === 'requesting'}>
                  <LocateFixed size={16} /> {geo.position ? 'Refresh my location' : 'Use my current location'}
                </button>
                {geo.position && <Badge tone="green"><MapPin size={13} /> {geo.position.lat.toFixed(5)}, {geo.position.lng.toFixed(5)}</Badge>}
              </div>
            </Field>
            {geo.error && <Alert tone="warning" title="Location unavailable">{geo.error}</Alert>}

            <Field label="Photo" hint="JPEG, PNG or WebP up to 5 MB. Photos are stored on the server if the API is available.">
              <div className="upload-zone">
                <Camera size={22} aria-hidden="true" />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => handlePhoto(event.target.files?.[0])}
                  aria-label="Upload a photo of the problem"
                />
              </div>
            </Field>
            {preview && (
              <div className="photo-preview">
                <img src={preview} alt="Preview of the selected road problem photo" />
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => { setPhoto(null); setPreview(null); clearFileInput(); }}><X size={14} /> Remove photo</button>
              </div>
            )}

            {error && <Alert tone="danger" title="Report could not be submitted">{error}</Alert>}
            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              {loading ? 'Submitting…' : <><FilePlus2 size={17} /> Submit report</>}
            </button>
          </form>
        </Card>

        <div className="stack">
          <Card>
            <SectionHeader eyebrow="Review process" title="What happens next?" />
            <div className="timeline">
              <div className="timeline-step current"><span className="timeline-dot" /> Pending — saved and visible with a warning label.</div>
              <div className="timeline-step"><span className="timeline-dot" /> Verified — a moderator has reviewed the report.</div>
              <div className="timeline-step"><span className="timeline-dot" /> Resolved — the reported condition has been addressed.</div>
            </div>
          </Card>
          <Card>
            <SectionHeader eyebrow="Safety" title="Do not put yourself at risk" />
            <ul>
              <li>Do not step into traffic or unsafe areas to take a photo.</li>
              <li>Report hazards from a safe location whenever possible.</li>
              <li>Emergency or life-threatening conditions should be reported to local emergency services.</li>
            </ul>
            <p className="muted small" style={{ marginTop: 14 }}><CheckCircle2 size={14} /> Guest reports are accepted with rate limiting. Signing in links reports to your account.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

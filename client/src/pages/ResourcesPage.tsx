import { useEffect, useMemo, useState } from 'react';
import { BatteryCharging, Bluetooth, BookOpen, ExternalLink, Search } from 'lucide-react';
import { WHEELCHAIR_CATEGORIES, WHEELCHAIR_CATEGORY_LABELS } from '@clearpath/shared';
import { Badge, Card, SectionHeader, StatePanel } from '../components/ui';
import { api } from '../lib/api';
import type { ResourceGuide, WheelchairResource } from '../types';

export function ResourcesPage() {
  const [items, setItems] = useState<WheelchairResource[]>([]);
  const [sources, setSources] = useState<ResourceGuide[]>([]);
  const [reviewedAt, setReviewedAt] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.resources()
      .then((data) => {
        setItems(data.items);
        setSources(data.sources);
        setReviewedAt(data.reviewedAt);
      })
      .catch((caught: Error) => setError(caught.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => items.filter((item) => {
    const matchesCategory = !category || item.category === category;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [item.name, item.description, ...item.features].join(' ').toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  }), [items, category, search]);

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Wheelchair resource library</Badge>
        <h1>Equipment information you can check</h1>
        <p>General guidance based on reputable accessibility and health sources. Exact dimensions, battery range, sensor support and Bluetooth compatibility must always be confirmed from the specific manufacturer or supplier.</p>
      </div>

      <AlertDemoNote />

      <Card>
        <div className="row">
          <div style={{ flex: '1 1 260px' }}>
            <label className="field-label" htmlFor="resource-search">Search resources</label>
            <div style={{ position: 'relative' }}>
              <Search size={17} style={{ position: 'absolute', left: 13, top: 14, color: 'var(--muted)' }} aria-hidden="true" />
              <input id="resource-search" className="input" style={{ paddingLeft: 40 }} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by type or feature" />
            </div>
          </div>
          <div style={{ flex: '1 1 220px' }}>
            <label className="field-label" htmlFor="resource-category">Category</label>
            <select id="resource-category" className="select" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {WHEELCHAIR_CATEGORIES.map((item) => <option key={item} value={item}>{WHEELCHAIR_CATEGORY_LABELS[item]}</option>)}
            </select>
          </div>
        </div>
      </Card>

      {loading && <StatePanel kind="loading" title="Loading resources" description="Reading the reviewed catalogue." />}
      {error && <StatePanel kind="error" title="Resources could not be loaded" description={error} />}
      {!loading && !error && filtered.length === 0 && <StatePanel kind="empty" title="No resources match" description="Try a different search term or category." />}

      {filtered.length > 0 && (
        <div className="grid grid-2">
          {filtered.map((item) => (
            <Card key={item.id} className="resource-card">
              <img className="resource-image" src={item.image} alt={`Illustration representing ${item.name}`} />
              <div className="resource-body">
                <Badge tone="teal">{WHEELCHAIR_CATEGORY_LABELS[item.category] || item.category}</Badge>
                <h3>{item.name}</h3>
                <p>{item.description}</p>

                <div className="resource-section">
                  <h4>Main features</h4>
                  <ul>{item.features.map((feature, index) => <li key={index}>{feature}</li>)}</ul>
                </div>
                <div className="resource-section">
                  <h4>Suitable usage</h4>
                  <ul>{item.suitableFor.map((entry, index) => <li key={index}>{entry}</li>)}</ul>
                </div>
                <div className="resource-section">
                  <h4>Mobility & accessibility considerations</h4>
                  <ul>{item.mobilityConsiderations.map((entry, index) => <li key={index}>{entry}</li>)}</ul>
                </div>
                <div className="resource-section">
                  <h4><BatteryCharging size={13} /> Battery information</h4>
                  <p>{item.battery.summary}</p>
                </div>
                <div className="resource-section">
                  <h4><Bluetooth size={13} /> Sensors & compatibility</h4>
                  <p>{item.sensorsBluetooth}</p>
                </div>

                <div className="guide-list">
                  {item.guides.map((guide) => (
                    <a key={guide.url} href={guide.url} target="_blank" rel="noreferrer"><ExternalLink size={13} /> {guide.title}</a>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <SectionHeader eyebrow="Sources" title="Referenced guidance" description={reviewedAt ? `Catalogue reviewed ${new Date(reviewedAt).toLocaleDateString()}.` : 'Catalogue sources.'} />
        <div className="list">
          {sources.map((source) => (
            <div className="list-item" key={source.url}>
              <div><strong>{source.title}</strong><p>{source.publisher}</p></div>
              <a className="text-link" href={source.url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open</a>
            </div>
          ))}
        </div>
        <p className="muted small" style={{ marginTop: 14 }}><BookOpen size={14} /> Images are generic illustrations, not photographs of specific products.</p>
      </Card>
    </div>
  );
}

function AlertDemoNote() {
  return (
    <Card className="card-flat">
      <p className="muted small">This is an educational catalogue, not a product recommendation or medical assessment. Consult a wheelchair service professional for individual fitting advice.</p>
    </Card>
  );
}

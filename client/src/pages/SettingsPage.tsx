import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Accessibility, Moon, Save, Sun, Type } from 'lucide-react';
import { Alert, Badge, Card, Field, SectionHeader, StatePanel, Toggle } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_PREFERENCES } from '@clearpath/shared';
import type { Preferences } from '../types';

export function SettingsPage() {
  const {
    theme, setTheme, fontScale, setFontScale, reduceMotion, setReduceMotion,
    language, setLanguage, preferences, setPreferences, notify
  } = useApp();
  const { user, savePreferences } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Preferences>(preferences);

  useEffect(() => {
    if (user?.preferences) setDraft({ ...DEFAULT_PREFERENCES, ...user.preferences });
  }, [user?.preferences]);

  const update = (key: keyof Preferences, value: boolean) => setDraft({ ...draft, [key]: value });

  const save = async () => {
    const previousPreferences = preferences;
    const previousLanguage = language;
    setSaving(true);
    setError(null);
    setPreferences(draft);
    setLanguage(draft.language);
    try {
      if (user) {
        await savePreferences(draft);
        notify('Preferences saved to your account and this device.', 'success');
      } else {
        notify('Preferences saved on this device.', 'success');
      }
    } catch (caught) {
      // Do not keep local changes that were not saved to the account.
      setLanguage(previousLanguage);
      setPreferences(previousPreferences);
      setDraft(previousPreferences);
      setError(caught instanceof Error ? caught.message : 'Preferences could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Settings</Badge>
        <h1>Make ClearPath work for you</h1>
        <p>Display and accessibility settings apply immediately on this device. Route preferences can also be synced to your account.</p>
      </div>

      <div className="grid grid-2">
        <div className="stack">
          <Card>
            <SectionHeader eyebrow="Display" title="Appearance" />
            <div className="row">
              <button className={`btn btn-sm ${theme === 'light' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTheme('light')}><Sun size={15} /> Light</button>
              <button className={`btn btn-sm ${theme === 'dark' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTheme('dark')}><Moon size={15} /> Dark</button>
            </div>
            <div className="divider" />
            <Field label="Text size" hint="Larger sizes improve readability for many users.">
              <select className="select" value={fontScale} onChange={(event) => setFontScale(event.target.value as 'normal' | 'large' | 'largest')}>
                <option value="normal">Normal</option>
                <option value="large">Large</option>
                <option value="largest">Largest</option>
              </select>
            </Field>
            <Toggle label="Reduce motion" description="Minimise transitions and animations." checked={reduceMotion} onChange={setReduceMotion} />
            <Field label="Language" hint="Applied when you save these preferences.">
              <select className="select" value={draft.language} onChange={(event) => setDraft({ ...draft, language: event.target.value as 'en' | 'bn' })}>
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </select>
            </Field>
            <p className="muted small"><Type size={14} /> Keyboard navigation and screen-reader landmarks are enabled throughout the app.</p>
          </Card>

          <Card>
            <SectionHeader eyebrow="Accessibility" title="Route preferences" description="These shape warnings and information, not verified guarantees." />
            <Toggle label="Wheelchair accessibility awareness" description="Highlight where verified accessibility data is missing." checked={draft.wheelchairAccessible} onChange={(value) => update('wheelchairAccessible', value)} />
            <Toggle label="Avoid stairs" description="Flag steps mentioned in walking directions." checked={draft.avoidStairs} onChange={(value) => update('avoidStairs', value)} />
            <Toggle label="Avoid broken footpaths" description="Cross-check nearby damaged-surface reports." checked={draft.avoidBrokenFootpaths} onChange={(value) => update('avoidBrokenFootpaths', value)} />
            <Toggle label="Prefer accessible crossings" description="Flag nearby unsafe-crossing reports." checked={draft.preferAccessibleCrossings} onChange={(value) => update('preferAccessibleCrossings', value)} />
            <Toggle label="Pedestrian-friendly routes" description="Use walking directions." checked={draft.pedestrianFriendly} onChange={(value) => update('pedestrianFriendly', value)} />
            {error && <Alert tone="danger" title="Save failed">{error}</Alert>}
            <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={() => void save()} disabled={saving}>
              <Save size={16} /> {saving ? 'Saving…' : user ? 'Save to account and device' : 'Save on this device'}
            </button>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader eyebrow="Account" title="Preference sync" />
            {user ? (
              <StatePanel kind="success" title={`Signed in as ${user.name}`} description="Your route preferences are synced after you save." />
            ) : (
              <StatePanel kind="info" title="Guest mode" description="Preferences are stored only in this browser. Sign in to sync them across devices." action={<Link className="btn btn-primary btn-sm" to="/auth">Sign in</Link>} />
            )}
          </Card>

          <Card>
            <SectionHeader eyebrow="Safety" title="Important limitation" />
            <p>ClearPath does not claim that a route is wheelchair accessible unless verified condition data supports that claim. Current report categories describe problems; they do not certify clear paths.</p>
            <p className="muted small" style={{ marginTop: 12 }}><Accessibility size={14} /> Always confirm critical conditions locally before travel.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

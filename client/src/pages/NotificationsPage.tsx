import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import { Alert, Badge, Card, SectionHeader, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { relativeTime } from '../lib/format';
import type { AppNotification } from '../types';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

export function NotificationsPage() {
  const { config, notify } = useApp();
  const { user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'demo'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    api.notifications()
      .then((result) => setItems(result.notifications))
      .catch((caught: Error) => setError(caught.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const markRead = async (id: string) => {
    setBusyId(id);
    try {
      await api.markNotificationRead(id);
      setItems((current) => current.map((note) => note.id === id ? { ...note, read: true } : note));
      notify('Notification marked as read.', 'success');
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Could not update notification.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const subscribe = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      notify('Push notifications are not supported in this browser.', 'error');
      return;
    }
    if (!config?.integrations.webPush.publicKey) {
      notify('Web push is not configured on the server.', 'error');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        notify('Notification permission was not granted.', 'error');
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.integrations.webPush.publicKey)
      });
      await api.subscribePush(subscription as unknown as PushSubscription);
      notify('Push subscription saved on the server.', 'success');
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Push subscription failed.', 'error');
    }
  };

  const visible = items.filter((note) => {
    if (filter === 'unread') return !note.read;
    if (filter === 'demo') return Boolean(note.isDemo);
    return true;
  });

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Notifications</Badge>
        <h1>Alerts and report updates</h1>
        <p>Demonstration records are clearly labelled. Web push delivery requires a configured server key and an explicit browser permission.</p>
      </div>

      {!user && <Alert tone="info" title="Guest view">You can read public notices. Sign in to mark personal notifications as read or subscribe to push delivery.</Alert>}

      <Card>
        <div className="row">
          <span className="muted small"><Bell size={15} /> Filter</span>
          {(['all', 'unread', 'demo'] as const).map((option) => (
            <button key={option} className={`chip-button ${filter === option ? 'selected' : ''}`} onClick={() => setFilter(option)}>
              {option === 'all' ? 'All' : option === 'unread' ? 'Unread' : 'Demo records'}
            </button>
          ))}
          <button className="btn btn-outline btn-sm" onClick={subscribe} disabled={!user || !config?.integrations.webPush.configured}>
            <BellRing size={15} /> Enable push
          </button>
          <button className="btn btn-outline btn-sm" onClick={load}><CheckCheck size={15} /> Refresh</button>
        </div>
        {!config?.integrations.webPush.configured && <p className="muted small" style={{ marginTop: 10 }}>Push delivery is not configured. Set <code>WEB_PUSH_PUBLIC_KEY</code> and a server VAPID private key to activate it.</p>}
      </Card>

      {error && <StatePanel kind="error" title="Notifications could not be loaded" description={error} />}
      {loading && <StatePanel kind="loading" title="Loading notifications" />}
      {!loading && visible.length === 0 && <StatePanel kind="empty" title="Nothing here" description="Change the filter or check back after a report update." />}

      {visible.length > 0 && (
        <Card>
          <SectionHeader title={`${visible.length} notification${visible.length === 1 ? '' : 's'}`} />
          <div className="list">
            {visible.map((note) => (
              <div key={note.id} className={`list-item notice-card ${note.read ? '' : 'unread'}`}>
                <div style={{ flex: 1 }}>
                  <div className="notice-title">
                    <strong>{note.title}</strong>
                    <div className="row" style={{ gap: 6 }}>
                      {note.isDemo && <Badge tone="amber">Demo</Badge>}
                      {!note.read && <Badge tone="blue">Unread</Badge>}
                    </div>
                  </div>
                  <p>{note.body}</p>
                  <p className="muted small">{relativeTime(note.createdAt)}</p>
                </div>
                {user && !note.read && (
                  <button className="btn btn-outline btn-sm" disabled={busyId === note.id} onClick={() => void markRead(note.id)}>Mark read</button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {!user && <Link className="btn btn-primary" to="/auth">Sign in to manage notifications</Link>}
    </div>
  );
}

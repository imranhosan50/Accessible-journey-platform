import { Link } from 'react-router-dom';
import { LogOut, Settings, User } from 'lucide-react';
import { Badge, Card, SectionHeader, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

const preferenceLabels: Record<string, string> = {
  wheelchairAccessible: 'Wheelchair accessibility awareness',
  avoidStairs: 'Avoid stairs',
  avoidBrokenFootpaths: 'Avoid broken footpaths',
  preferAccessibleCrossings: 'Prefer accessible crossings',
  pedestrianFriendly: 'Pedestrian-friendly routes'
};

export function ProfilePage() {
  const { user, loading, logout } = useAuth();
  const { notify } = useApp();

  if (loading) return <StatePanel kind="loading" title="Loading profile" description="Checking your saved session." />;

  if (!user) {
    return (
      <Card>
        <StatePanel
          kind="info"
          title="You are using ClearPath as a guest"
          description="Sign in to sync accessibility preferences, link reports to your account and manage notifications across devices."
          action={<Link className="btn btn-primary btn-sm" to="/auth">Sign in or create an account</Link>}
        />
      </Card>
    );
  }

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">User profile</Badge>
        <h1>{user.name}</h1>
        <p>Your accessibility choices help ClearPath provide relevant warnings. They never create a guarantee of route safety.</p>
      </div>

      <div className="grid grid-2">
        <Card>
          <SectionHeader eyebrow="Account" title="Details" />
          <div className="list">
            <div className="list-item"><div><strong><User size={15} /> {user.name}</strong><p>{user.email}</p></div><Badge tone={user.role === 'moderator' ? 'teal' : 'neutral'}>{user.role}</Badge></div>
            <div className="list-item"><div><strong>Member since</strong><p>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Not available'}</p></div></div>
          </div>
          <div className="row" style={{ marginTop: 18 }}>
            <Link className="btn btn-outline btn-sm" to="/settings"><Settings size={15} /> Edit preferences</Link>
            <button className="btn btn-danger btn-sm" onClick={() => { logout(); notify('You have been signed out.', 'success'); }}><LogOut size={15} /> Sign out</button>
          </div>
        </Card>

        <Card>
          <SectionHeader eyebrow="Preferences" title="Saved accessibility choices" />
          <div className="list">
            {Object.entries(preferenceLabels).map(([key, label]) => (
              <div className="list-item" key={key}>
                <div><strong>{label}</strong><p>Applies to route warnings and information.</p></div>
                <Badge tone={(user.preferences as unknown as Record<string, boolean>)[key] ? 'green' : 'neutral'}>
                  {(user.preferences as unknown as Record<string, boolean>)[key] ? 'On' : 'Off'}
                </Badge>
              </div>
            ))}
            <div className="list-item"><div><strong>Language</strong><p>Voice and interface preference.</p></div><Badge tone="teal">{user.preferences.language === 'bn' ? 'বাংলা' : 'English'}</Badge></div>
          </div>
        </Card>
      </div>
    </div>
  );
}

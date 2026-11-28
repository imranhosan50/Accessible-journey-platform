import { Link, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { Card, StatePanel } from './components/ui';
import { AiPage } from './pages/AiPage';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { LocationPage } from './pages/LocationPage';
import { NavigationPage } from './pages/NavigationPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportDetailPage } from './pages/ReportDetailPage';
import { ReportPage } from './pages/ReportPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { RoadConditionsPage } from './pages/RoadConditionsPage';
import { SafetyPage } from './pages/SafetyPage';
import { SettingsPage } from './pages/SettingsPage';
import { SmartWheelchairPage } from './pages/SmartWheelchairPage';
import { VoicePage } from './pages/VoicePage';
import { WeatherPage } from './pages/WeatherPage';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="navigation" element={<NavigationPage />} />
        <Route path="weather" element={<WeatherPage />} />
        <Route path="location" element={<LocationPage />} />
        <Route path="conditions" element={<RoadConditionsPage />} />
        <Route path="conditions/:id" element={<ReportDetailPage />} />
        <Route path="report" element={<ReportPage />} />
        <Route path="ai" element={<AiPage />} />
        <Route path="resources" element={<ResourcesPage />} />
        <Route path="voice" element={<VoicePage />} />
        <Route path="safety" element={<SafetyPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="auth" element={<AuthPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="smart-wheelchair" element={<SmartWheelchairPage />} />
        <Route
          path="*"
          element={
            <Card>
              <StatePanel
                kind="empty"
                title="Page not found"
                description="The page you requested does not exist."
                action={<Link className="btn btn-primary btn-sm" to="/">Return to dashboard</Link>}
              />
            </Card>
          }
        />
      </Route>
    </Routes>
  );
}

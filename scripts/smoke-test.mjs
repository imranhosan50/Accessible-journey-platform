const base = process.env.API_BASE || 'http://localhost:4000/api';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function call(label, path, init = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) }
  });
  const body = await response.json().catch(() => ({}));
  console.log(`${label}: ${response.status} ${JSON.stringify(body).slice(0, 220)}`);
  return { response, body };
}

for (let attempt = 0; attempt < 15; attempt++) {
  try {
    await call('health', '/health');
    break;
  } catch {
    if (attempt === 14) throw new Error('API did not start in time.');
    await sleep(500);
  }
}

await call('config', '/config');
await call('resources', '/resources');
await call('weather-unavailable', '/weather?lat=23.8&lng=90.4');
await call('maps-unconfigured', '/maps/directions', {
  method: 'POST',
  body: JSON.stringify({ origin: { lat: 23.8, lng: 90.4 }, destination: 'Test place' })
});
await call('invalid-report', '/reports', {
  method: 'POST',
  body: JSON.stringify({ category: 'not_a_category', description: 'short' })
});

const email = `smoke_${Date.now()}@example.com`;
const registered = await call('register', '/auth/register', {
  method: 'POST',
  body: JSON.stringify({ name: 'Smoke Test', email, password: 'StrongPass123!' })
});
const token = registered.body.token;

if (token) {
  await call('me', '/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  await call('preferences', '/auth/preferences', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ avoidStairs: true })
  });
}

const report = await call('create-report', '/reports', {
  method: 'POST',
  body: JSON.stringify({
    category: 'damaged_footpath',
    description: 'Smoke test report: broken pavement near the entrance.',
    latitude: 23.81,
    longitude: 90.41,
    reportedAt: new Date().toISOString()
  })
});
const reportId = report.body.report?.id;

if (reportId && token) {
  await call('forbidden-status', `/reports/${reportId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status: 'verified' })
  });
}

await call('list-reports', '/reports?lat=23.81&lng=90.41&radiusKm=5');
await call('notifications', '/notifications');
await call('ai-status', '/ai/status');

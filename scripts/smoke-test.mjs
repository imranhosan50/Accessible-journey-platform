const base = process.env.API_BASE || 'http://localhost:4000/api';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failures = [];
let checks = 0;

function expect(label, condition, detail = '') {
  checks += 1;
  if (condition) console.log(`PASS ${label}`);
  else {
    failures.push(label);
    console.error(`FAIL ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function call(label, path, init = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) }
  });
  const body = await response.json().catch(() => ({}));
  console.log(`${label}: ${response.status} ${JSON.stringify(body).slice(0, 160)}`);
  return { response, body };
}

for (let attempt = 0; attempt < 15; attempt++) {
  try {
    const health = await call('health', '/health');
    expect('health responds OK', health.response.status === 200 && health.body.status === 'ok');
    break;
  } catch (error) {
    if (attempt === 14) throw new Error(`API did not start in time: ${error.message}`);
    await sleep(500);
  }
}

const config = await call('config', '/config');
expect('config endpoint', config.response.status === 200 && Boolean(config.body.integrations));

const resources = await call('resources', '/resources');
expect('resource library', resources.response.status === 200 && Array.isArray(resources.body.items) && resources.body.items.length > 0);

const weather = await call('weather-unavailable', '/weather?lat=23.8&lng=90.4');
expect('weather returns structured state', weather.response.status === 200 && typeof weather.body.live === 'boolean');

const maps = await call('maps-unconfigured', '/maps/directions', {
  method: 'POST',
  body: JSON.stringify({ origin: { lat: 23.8, lng: 90.4 }, destination: 'Test place' })
});
expect('directions endpoint responds', [200, 503].includes(maps.response.status));

const invalidReport = await call('invalid-report', '/reports', {
  method: 'POST',
  body: JSON.stringify({ category: 'not_a_category', description: 'short' })
});
expect('invalid report is rejected', invalidReport.response.status === 400);

const unauthorized = await call('auth-required', '/auth/me');
expect('protected route requires a token', unauthorized.response.status === 401);

const malformed = await fetch(`${base}/reports`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{not json'
});
expect('malformed JSON is a 400, not a 500', malformed.status === 400);

const missing = await call('unknown-api-route', '/this-route-does-not-exist');
expect('unknown API route is a 404', missing.response.status === 404);

const email = `smoke_${Date.now()}@example.com`;
const registered = await call('register', '/auth/register', {
  method: 'POST',
  body: JSON.stringify({ name: 'Smoke Test', email, password: 'StrongPass123!' })
});
expect('registration issues a token', registered.response.status === 201 && Boolean(registered.body.token));
const token = registered.body.token;

if (token) {
  const me = await call('me', '/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  expect('session lookup', me.response.status === 200 && me.body.user?.email === email);
  const preferences = await call('preferences', '/auth/preferences', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ avoidStairs: true })
  });
  expect('preferences saved', preferences.response.status === 200 && preferences.body.user?.preferences?.avoidStairs === true);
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
expect('report created as pending', report.response.status === 201 && report.body.report?.status === 'pending');
const reportId = report.body.report?.id;

if (reportId && token) {
  const forbidden = await call('forbidden-status', `/reports/${reportId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status: 'verified' })
  });
  expect('non-moderator cannot verify', forbidden.response.status === 403);
}

const list = await call('list-reports', '/reports?lat=23.81&lng=90.41&radiusKm=5');
expect('newest report is listed', list.response.status === 200 && list.body.reports?.some((item) => item.id === reportId));

// This catches sorting the full report set after slicing by limit.
const newestReport = await call('create-newest-report', '/reports', {
  method: 'POST',
  body: JSON.stringify({
    category: 'damaged_footpath',
    description: 'Smoke test report: newest entry for sort verification.',
    latitude: 23.81,
    longitude: 90.41,
    reportedAt: new Date().toISOString()
  })
});
const newestId = newestReport.body.report?.id;
expect('second report created', newestReport.response.status === 201 && Boolean(newestId));
if (newestId) {
  const limited = await call('limited-reports', '/reports?limit=1');
  expect('limit=1 returns the newest report', limited.response.status === 200 && limited.body.reports?.[0]?.id === newestId);
}

const notifications = await call('notifications', '/notifications');
expect('notifications endpoint', notifications.response.status === 200 && Array.isArray(notifications.body.notifications));

const ai = await call('ai-status', '/ai/status');
expect('AI status endpoint', ai.response.status === 200 && typeof ai.body.configured === 'boolean');

console.log(`\n${checks - failures.length}/${checks} checks passed.`);
if (failures.length) {
  console.error(`Failed checks: ${failures.join(', ')}`);
  process.exitCode = 1;
}

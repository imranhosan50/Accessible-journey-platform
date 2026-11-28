import type {
  AppNotification,
  Coordinates,
  DirectionsResult,
  IntegrationConfig,
  Preferences,
  Report,
  User,
  WeatherData,
  WheelchairResource
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// localStorage can throw in private/sandboxed browsing contexts. Sessions then
// stay in memory for the current page instead of crashing the whole app.
let memoryToken: string | null = null;

export function getToken() {
  try {
    return window.localStorage.getItem('clearpath_token') ?? memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setToken(token: string | null) {
  memoryToken = token;
  try {
    if (token) window.localStorage.setItem('clearpath_token', token);
    else window.localStorage.removeItem('clearpath_token');
  } catch {
    // In-memory session only.
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the ClearPath server. Check your connection.');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code || 'REQUEST_FAILED',
      payload?.error?.message || 'The request could not be completed.',
      payload?.error?.details
    );
  }
  return payload as T;
}

const query = (params: Record<string, string | number | undefined | boolean>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  const result = search.toString();
  return result ? `?${result}` : '';
};

export const api = {
  config: () => request<IntegrationConfig>('/config'),
  health: () => request<{ status: string }>('/health'),
  register: (input: { name: string; email: string; password: string; preferences?: Partial<Preferences> }) =>
    request<{ token: string; user: User }>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  login: (input: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  me: () => request<{ user: User }>('/auth/me'),
  updatePreferences: (preferences: Partial<Preferences>) =>
    request<{ user: User }>('/auth/preferences', { method: 'PATCH', body: JSON.stringify(preferences) }),

  directions: (input: {
    origin: Coordinates | string;
    destination: Coordinates | string;
    preferences?: Partial<Preferences>;
  }) => request<DirectionsResult>('/maps/directions', { method: 'POST', body: JSON.stringify(input) }),
  geocode: (address: string) =>
    request<{ result: { formattedAddress: string; location: Coordinates } | null }>(
      `/maps/geocode${query({ address })}`
    ),

  weather: (lat: number, lng: number) => request<WeatherData>(`/weather${query({ lat, lng })}`),

  reports: (params: Record<string, string | number | undefined> = {}) =>
    request<{ reports: Report[] }>(`/reports${query(params)}`),
  report: (id: string) => request<{ report: Report }>(`/reports/${encodeURIComponent(id)}`),
  createReport: (input: unknown) =>
    request<{ report: Report }>('/reports', { method: 'POST', body: JSON.stringify(input) }),
  updateReportStatus: (id: string, status: string) =>
    request<{ report: Report }>(`/reports/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  resources: () =>
    request<{ items: WheelchairResource[]; sources: Array<{ title: string; url: string; publisher: string }>; reviewedAt: string }>(
      '/resources'
    ),
  notifications: () => request<{ notifications: AppNotification[] }>('/notifications'),
  markNotificationRead: (id: string) =>
    request<{ notification: AppNotification }>(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH'
    }),
  subscribePush: (subscription: PushSubscription) =>
    request<{ subscribed: boolean }>('/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify({ subscription })
    }),

  aiStatus: () => request<{ configured: boolean; status: string; note: string }>('/ai/status'),
  analyzeImage: (image: { name: string; mimeType: string; data: string }) =>
    request<{
      status: string;
      configured: boolean;
      reviewRequired?: boolean;
      detections: Array<{ label: string; category: string; confidence: number | null }>;
      note?: string;
    }>('/ai/analyze', { method: 'POST', body: JSON.stringify({ image }) })
};

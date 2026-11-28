export type Preferences = {
  wheelchairAccessible: boolean;
  avoidStairs: boolean;
  avoidBrokenFootpaths: boolean;
  preferAccessibleCrossings: boolean;
  pedestrianFriendly: boolean;
  language: 'en' | 'bn';
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'moderator';
  preferences: Preferences;
  createdAt?: string;
};

export type Coordinates = { lat: number; lng: number };

export type Report = {
  id: string;
  category: string;
  description: string;
  address?: string;
  location: { address?: string; coordinates: Coordinates | null };
  status: 'pending' | 'verified' | 'resolved';
  photoUrl?: string | null;
  reportedAt: string;
  createdAt: string;
  reporterType?: 'user' | 'guest';
};

export type IntegrationConfig = {
  integrations: {
    googleMaps: { configured: boolean; browserKey: string | null; serverDirections: boolean };
    weather: { configured: boolean; alertsConfigured: boolean };
    ai: { configured: boolean };
    voice: { browserApi: boolean; cloudProviderConfigured: boolean };
    webPush: { configured: boolean; publicKey?: string | null };
  };
  dataStore: string;
  mode: string;
};

export type WeatherData = {
  live: boolean;
  status: string;
  reason?: string;
  source?: string;
  observedAt?: string;
  current: {
    temperature: number;
    feelsLike: number;
    humidity: number | null;
    windSpeed: number | null;
    rainProbability: number;
    main: string;
    description: string;
    icon?: string | null;
    location?: string;
  } | null;
  forecast: Array<{
    date: string;
    minTemp: number | null;
    maxTemp: number | null;
    rainProbability: number;
    condition: string;
  }>;
  alerts: {
    available: boolean;
    reason?: string;
    items?: Array<{ event: string; start: string; end: string; description: string }>;
  };
  advisory: string[];
  nearbyReportCount?: number;
};

export type RouteStep = { instruction: string; distance: string; duration: string };

export type RouteOption = {
  id: string;
  summary: string;
  distance: string;
  duration: string;
  startAddress: string;
  endAddress: string;
  polyline: string;
  steps: RouteStep[];
  warnings: string[];
};

export type DirectionsResult = {
  routes: RouteOption[];
  accessibility: {
    verified: boolean;
    label: string;
    nearbyReports: Array<{ id: string; category: string; status: string; description: string }>;
    notes: string[];
  };
};

export type ResourceGuide = { title: string; url: string; publisher: string };

export type WheelchairResource = {
  id: string;
  category: string;
  name: string;
  image: string;
  description: string;
  features: string[];
  suitableFor: string[];
  mobilityConsiderations: string[];
  battery: { available: boolean; summary: string };
  sensorsBluetooth: string;
  guides: ResourceGuide[];
};

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  isDemo?: boolean;
  read: boolean;
  createdAt: string;
  userId?: string | null;
};

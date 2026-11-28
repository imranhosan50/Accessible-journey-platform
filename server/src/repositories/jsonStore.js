import fs from 'node:fs/promises';
import path from 'node:path';
import { conflict } from '../lib/HttpError.js';
import { slugId } from '../lib/format.js';

const EMPTY = () => ({
  users: [],
  reports: [],
  notifications: [
    {
      id: 'demo_notice_1',
      title: 'Demo notice — verify conditions before travel',
      body: 'Community reports in this environment are demonstration records. A route is never confirmed safe until an authorised reviewer verifies its conditions.',
      type: 'accessibility',
      isDemo: true,
      read: false,
      readBy: [],
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo_notice_2',
      title: 'Demo notice — connect live weather',
      body: 'Live forecasts appear when an OpenWeatherMap key is configured on the server. Sample values are always labelled as examples.',
      type: 'weather',
      isDemo: true,
      read: false,
      readBy: [],
      createdAt: new Date().toISOString()
    }
  ],
  subscriptions: []
});

export async function createJsonStore(serverDir) {
  const dataDir = path.join(serverDir, 'data');
  const filePath = path.join(dataDir, 'store.json');
  await fs.mkdir(dataDir, { recursive: true });

  let data;
  try {
    data = JSON.parse(await fs.readFile(filePath, 'utf8'));
    if (!['users', 'reports', 'notifications', 'subscriptions'].every((key) => Array.isArray(data[key]))) {
      throw new Error('Unrecognised data file shape.');
    }
  } catch (error) {
    // Keep the unreadable file for inspection instead of silently destroying it.
    const raw = await fs.readFile(filePath, 'utf8').catch(() => null);
    if (raw) {
      const backupPath = `${filePath}.corrupt-${Date.now()}`;
      await fs.writeFile(backupPath, raw, 'utf8').catch(() => {});
      console.warn('[ClearPath] Local store was unreadable; backed it up to', backupPath);
    }
    console.warn('[ClearPath] Starting with empty local data:', error.message);
    data = EMPTY();
  }

  // A failed write must not permanently poison every later write.
  let writeQueue = Promise.resolve();
  const persist = () => {
    writeQueue = writeQueue.catch(() => {}).then(() => fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8'));
    return writeQueue;
  };
  await persist();

  const clone = (value) => (value ? structuredClone(value) : null);
  const notificationView = (note, userId) => {
    const view = clone(note);
    if (!view) return null;
    if (userId && !view.userId) view.read = Boolean(view.readBy?.includes(userId));
    return view;
  };
  const reportView = (report) => {
    const view = clone(report);
    if (!view) return null;
    delete view.reporterId;
    delete view.verifiedBy;
    return view;
  };

  return {
    kind: 'json',
    async findUserByEmail(email) {
      return clone(data.users.find((user) => user.email === email.toLowerCase())) || null;
    },
    async findUserById(id) {
      return clone(data.users.find((user) => user.id === id)) || null;
    },
    async createUser(user) {
      const email = user.email.toLowerCase();
      if (data.users.some((existing) => existing.email === email)) {
        throw conflict('An account with that email already exists.');
      }
      const record = { ...user, email, id: user.id || slugId('usr'), createdAt: new Date().toISOString() };
      data.users.push(record);
      await persist();
      return clone(record);
    },
    async updateUser(id, patch) {
      const index = data.users.findIndex((user) => user.id === id);
      if (index === -1) return null;
      data.users[index] = { ...data.users[index], ...patch };
      await persist();
      return clone(data.users[index]);
    },
    async listReports(filters = {}) {
      let reports = data.reports.map(reportView);
      if (filters.status) reports = reports.filter((r) => r.status === filters.status);
      if (filters.category) reports = reports.filter((r) => r.category === filters.category);
      // Sort first: reports are appended, so slicing first hides the newest.
      reports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      if (filters.limit) reports = reports.slice(0, filters.limit);
      return reports;
    },
    async findReportById(id) {
      return reportView(data.reports.find((report) => report.id === id));
    },
    // Internal use only: includes the reporter id for notification targeting.
    async findReportForUpdate(id) {
      return clone(data.reports.find((report) => report.id === id));
    },
    async createReport(report) {
      const record = {
        ...report,
        id: report.id || slugId('rpt'),
        status: report.status || 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      data.reports.push(record);
      await persist();
      return reportView(record);
    },
    async updateReport(id, patch) {
      const index = data.reports.findIndex((report) => report.id === id);
      if (index === -1) return null;
      data.reports[index] = {
        ...data.reports[index],
        ...patch,
        updatedAt: new Date().toISOString()
      };
      await persist();
      return reportView(data.reports[index]);
    },
    async listNotifications({ userId } = {}) {
      return data.notifications
        .filter((note) => !note.userId || (userId && note.userId === userId))
        .map((note) => notificationView(note, userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    async createNotification(notification) {
      const record = {
        ...notification,
        id: notification.id || slugId('ntf'),
        read: false,
        readBy: [],
        createdAt: new Date().toISOString()
      };
      data.notifications.push(record);
      await persist();
      return notificationView(record, notification.userId || null);
    },
    async markNotificationRead(id, userId) {
      const note = data.notifications.find((item) => item.id === id);
      if (!note || (note.userId && note.userId !== userId)) return null;
      if (note.userId === userId) note.read = true;
      else {
        note.readBy ||= [];
        if (!note.readBy.includes(userId)) note.readBy.push(userId);
      }
      await persist();
      return notificationView(note, userId);
    },
    async subscribePush(userId, subscription) {
      const existing = data.subscriptions.find((item) => item.userId === userId);
      if (existing) existing.subscription = subscription;
      else data.subscriptions.push({ userId, subscription });
      await persist();
      return clone(subscription);
    }
  };
}

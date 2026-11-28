import fs from 'node:fs/promises';
import path from 'node:path';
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
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo_notice_2',
      title: 'Demo notice — connect live weather',
      body: 'Live forecasts appear when an OpenWeatherMap key is configured on the server. Sample values are always labelled as examples.',
      type: 'weather',
      isDemo: true,
      read: false,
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
  } catch {
    data = EMPTY();
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  let writeQueue = Promise.resolve();
  const persist = () => {
    writeQueue = writeQueue.then(() => fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8'));
    return writeQueue;
  };

  const clone = (value) => (value ? structuredClone(value) : null);

  return {
    kind: 'json',
    async findUserByEmail(email) {
      return clone(data.users.find((user) => user.email === email.toLowerCase())) || null;
    },
    async findUserById(id) {
      return clone(data.users.find((user) => user.id === id)) || null;
    },
    async createUser(user) {
      const record = { ...user, id: user.id || slugId('usr'), createdAt: new Date().toISOString() };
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
      let reports = data.reports.map(clone);
      if (filters.status) reports = reports.filter((r) => r.status === filters.status);
      if (filters.category) reports = reports.filter((r) => r.category === filters.category);
      if (filters.limit) reports = reports.slice(0, filters.limit);
      return reports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    async findReportById(id) {
      return clone(data.reports.find((report) => report.id === id)) || null;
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
      return clone(record);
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
      return clone(data.reports[index]);
    },
    async listNotifications({ userId } = {}) {
      return data.notifications
        .filter((note) => !note.userId || (userId && note.userId === userId))
        .map(clone)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    async createNotification(notification) {
      const record = {
        ...notification,
        id: notification.id || slugId('ntf'),
        read: false,
        createdAt: new Date().toISOString()
      };
      data.notifications.push(record);
      await persist();
      return clone(record);
    },
    async markNotificationRead(id, userId) {
      const note = data.notifications.find((item) => item.id === id);
      if (!note || (note.userId && note.userId !== userId)) return null;
      note.read = true;
      await persist();
      return clone(note);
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

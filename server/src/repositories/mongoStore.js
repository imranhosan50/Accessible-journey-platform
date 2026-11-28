import mongoose from 'mongoose';
import { conflict } from '../lib/HttpError.js';

const toPlain = (doc) => {
  if (!doc) return null;
  const value = doc.toObject({ virtuals: true });
  value.id = value.id || value._id?.toString();
  return value;
};

const hasValidId = (id) => typeof id === 'string' && mongoose.isValidObjectId(id);

const notificationView = (doc, userId) => {
  const note = toPlain(doc);
  if (!note) return null;
  if (userId && !note.userId) note.read = Boolean(note.readBy?.includes(userId));
  return note;
};

export async function createMongoStore(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  const preferences = {
    wheelchairAccessible: { type: Boolean, default: false },
    avoidStairs: { type: Boolean, default: false },
    avoidBrokenFootpaths: { type: Boolean, default: false },
    preferAccessibleCrossings: { type: Boolean, default: false },
    pedestrianFriendly: { type: Boolean, default: true },
    language: { type: String, default: 'en' }
  };

  const User = mongoose.model('User', new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'moderator'], default: 'user' },
    preferences: { type: preferences, default: {} }
  }, { timestamps: true, virtuals: true }));

  const Report = mongoose.model('Report', new mongoose.Schema({
    reporterId: { type: String, default: null },
    reporterType: { type: String, enum: ['user', 'guest'], default: 'guest' },
    category: { type: String, required: true },
    description: { type: String, required: true },
    address: { type: String, default: '' },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    photoUrl: { type: String, default: null },
    reportedAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'verified', 'resolved'], default: 'pending' },
    verifiedBy: { type: String, default: null }
  }, { timestamps: true, virtuals: true }));

  const Notification = mongoose.model('Notification', new mongoose.Schema({
    userId: { type: String, default: null },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    isDemo: { type: Boolean, default: false },
    read: { type: Boolean, default: false },
    readBy: { type: [String], default: [] },
    data: { type: mongoose.Schema.Types.Mixed, default: {} }
  }, { timestamps: true, virtuals: true }));

  const PushSubscription = mongoose.model('PushSubscription', new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    subscription: { type: mongoose.Schema.Types.Mixed, required: true }
  }, { timestamps: true }));

  const reportShape = (report) => {
    const plain = toPlain(report);
    if (!plain) return null;
    const { reporterId: _reporterId, verifiedBy: _verifiedBy, ...publicReport } = plain;
    return {
      ...publicReport,
      location: {
        address: report.address || '',
        coordinates:
          Number.isFinite(report.lat) && Number.isFinite(report.lng)
            ? { lat: report.lat, lng: report.lng }
            : null
      }
    };
  };

  return {
    kind: 'mongodb',
    async findUserByEmail(email) {
      return toPlain(await User.findOne({ email: email.toLowerCase() }));
    },
    async findUserById(id) {
      if (!hasValidId(id)) return null;
      return toPlain(await User.findById(id));
    },
    async createUser(user) {
      try {
        const doc = await User.create({
          name: user.name,
          email: user.email,
          passwordHash: user.passwordHash,
          role: user.role,
          preferences: user.preferences
        });
        return toPlain(doc);
      } catch (error) {
        if (error?.code === 11000) throw conflict('An account with that email already exists.');
        throw error;
      }
    },
    async updateUser(id, patch) {
      if (!hasValidId(id)) return null;
      return toPlain(await User.findByIdAndUpdate(id, patch, { new: true, runValidators: true }));
    },
    async listReports(filters = {}) {
      const query = {};
      if (filters.status) query.status = filters.status;
      if (filters.category) query.category = filters.category;
      const queryBuilder = Report.find(query).sort({ createdAt: -1 });
      if (filters.limit) queryBuilder.limit(filters.limit);
      return (await queryBuilder).map(reportShape);
    },
    async findReportById(id) {
      if (!hasValidId(id)) return null;
      return reportShape(await Report.findById(id));
    },
    // Internal use only: includes the reporter id for notification targeting.
    async findReportForUpdate(id) {
      if (!hasValidId(id)) return null;
      return toPlain(await Report.findById(id));
    },
    async createReport(report) {
      const coords = report.location?.coordinates;
      const doc = await Report.create({
        reporterId: report.reporterId,
        reporterType: report.reporterType,
        category: report.category,
        description: report.description,
        address: report.location?.address || '',
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        photoUrl: report.photoUrl,
        reportedAt: report.reportedAt,
        status: report.status || 'pending'
      });
      return reportShape(doc);
    },
    async updateReport(id, patch) {
      if (!hasValidId(id)) return null;
      const mongoPatch = { ...patch };
      if (patch.location) {
        mongoPatch.address = patch.location.address;
        mongoPatch.lat = patch.location.coordinates?.lat ?? null;
        mongoPatch.lng = patch.location.coordinates?.lng ?? null;
        delete mongoPatch.location;
      }
      const report = await Report.findByIdAndUpdate(id, mongoPatch, { new: true, runValidators: true });
      return reportShape(report);
    },
    async listNotifications({ userId } = {}) {
      const query = userId ? { $or: [{ userId }, { userId: null }] } : { userId: null };
      return (await Notification.find(query).sort({ createdAt: -1 })).map((note) => notificationView(note, userId));
    },
    async createNotification(notification) {
      return notificationView(await Notification.create(notification), notification.userId || null);
    },
    async markNotificationRead(id, userId) {
      if (!hasValidId(id)) return null;
      const note = await Notification.findOne({ _id: id, $or: [{ userId }, { userId: null }] });
      if (!note) return null;
      const update = note.userId ? { read: true } : { $addToSet: { readBy: userId } };
      return notificationView(
        await Notification.findByIdAndUpdate(id, update, { new: true }),
        userId
      );
    },
    async subscribePush(userId, subscription) {
      await PushSubscription.findOneAndUpdate(
        { userId },
        { subscription },
        { upsert: true, new: true }
      );
      return subscription;
    }
  };
}

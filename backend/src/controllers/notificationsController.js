const mongoose = require('mongoose');
const { Notification } = require('../models');
const { ApiError } = require('../middleware/errorHandler');

const MAX_ITEMS = 50;

const toJson = (n) => ({
  id: String(n._id),
  type: n.type,
  title: n.title,
  body: n.body,
  eventId: n.eventId ? String(n.eventId) : null,
  readAt: n.readAt || null,
  createdAt: n.createdAt,
});

// GET /notifications?unread=true (SB2-14). Newest first, at most 50.
async function list(req, res) {
  const filter = { userId: req.user._id };
  if (req.query.unread === 'true') filter.readAt = null;
  const [items, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1, _id: -1 }).limit(MAX_ITEMS).lean(),
    Notification.countDocuments({ userId: req.user._id, readAt: null }),
  ]);
  res.json({ unreadCount, items: items.map(toJson) });
}

// POST /notifications/:id/read. Only your own. Safe to repeat.
async function markRead(req, res) {
  const notFound = () => new ApiError(404, 'NOT_FOUND', 'We could not find that notification.');
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, readAt: null },
    { $set: { readAt: new Date() } },
    { new: true }
  ).lean();
  if (n) return res.json(toJson(n));
  const existing = await Notification.findOne({ _id: req.params.id, userId: req.user._id }).lean();
  if (!existing) throw notFound();
  return res.json(toJson(existing));
}

// POST /notifications/read-all
async function markAllRead(req, res) {
  const r = await Notification.updateMany({ userId: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ updated: r.modifiedCount || 0, unreadCount: 0 });
}

module.exports = { list, markRead, markAllRead };

const { Event, Setting } = require('../models');
const { PUBLIC_FILTER, upcomingFilter } = require('../utils/eventQueries');

// GET /settings/event-categories (CAT-02, CAT-04). Any signed-in user.
// Active categories in the admin's order, with how many upcoming events students can see.
async function getEventCategories(req, res) {
  const setting = await Setting.findOne().select('eventCategories').lean();
  const active = ((setting && setting.eventCategories) || []).filter((c) => c.isActive);
  const rows = await Event.aggregate([
    { $match: { $and: [PUBLIC_FILTER, upcomingFilter()] } },
    { $unwind: '$eventCategories' },
    { $group: { _id: '$eventCategories', n: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map((r) => [r._id, r.n]));
  res.json(active.map((c) => ({ key: c.key, name: c.name, upcomingCount: counts.get(c.key) || 0 })));
}

module.exports = { getEventCategories };

// What the logged-in user has done with each event: their registration and whether
// they starred it. Passed to serializeEvent as its last argument.

const { Registration, Favourite } = require('../models');

// Returns a function: (event) => { myRegistration, isFavourite }
async function loadViewerExtras(userId, eventIds) {
  const [regs, favs] = await Promise.all([
    Registration.find({ userId, eventId: { $in: eventIds } }).lean(),
    Favourite.find({ userId, eventId: { $in: eventIds } }).select('eventId').lean(),
  ]);
  const mine = new Map(
    regs.map((r) => [String(r.eventId), { status: r.status, registeredAt: r.registeredAt.toISOString() }])
  );
  const starred = new Set(favs.map((f) => String(f.eventId)));
  return (event) => ({
    myRegistration: mine.get(String(event._id)) || null,
    isFavourite: starred.has(String(event._id)),
  });
}

module.exports = { loadViewerExtras };

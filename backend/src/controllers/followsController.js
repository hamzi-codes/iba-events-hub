const mongoose = require('mongoose');
const { Organisation, Follow } = require('../models');
const { ApiError } = require('../middleware/errorHandler');

const NOT_FOUND = () => new ApiError(404, 'NOT_FOUND', 'We could not find that organisation.');

async function activeOrg(id) {
  if (!mongoose.isValidObjectId(id)) throw NOT_FOUND();
  const org = await Organisation.findById(id).select('_id isActive').lean();
  if (!org) throw NOT_FOUND();
  return org;
}

// PUT /organisations/:id/follow (SB2-10). Safe to repeat.
async function follow(req, res) {
  const org = await activeOrg(req.params.id);
  if (!org.isActive) throw NOT_FOUND();
  await Follow.updateOne(
    { userId: req.user._id, organisationId: org._id },
    { $setOnInsert: { userId: req.user._id, organisationId: org._id } },
    { upsert: true }
  );
  res.json({ isFollowing: true });
}

// DELETE /organisations/:id/follow. Safe to repeat, and works for inactive organisations too.
async function unfollow(req, res) {
  const org = await activeOrg(req.params.id);
  await Follow.deleteOne({ userId: req.user._id, organisationId: org._id });
  res.json({ isFollowing: false });
}

// GET /my/follows
async function myFollows(req, res) {
  const follows = await Follow.find({ userId: req.user._id }).populate('organisationId', 'name category').lean();
  const items = follows
    .filter((f) => f.organisationId)
    .map((f) => ({
      organisationId: String(f.organisationId._id),
      name: f.organisationId.name,
      category: f.organisationId.category,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(items);
}

// Which of these organisations does the user follow? Used for isFollowing on GET /organisations.
async function followedSet(userId, organisationIds) {
  const rows = await Follow.find({ userId, organisationId: { $in: organisationIds } }).select('organisationId').lean();
  return new Set(rows.map((r) => String(r.organisationId)));
}

module.exports = { follow, unfollow, myFollows, followedSet };

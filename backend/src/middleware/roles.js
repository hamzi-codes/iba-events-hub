const { ApiError } = require('./errorHandler');

// Use after requireAuth. Example: router.use(requireAuth, requireRole('admin'))
function requireRole(...allowed) {
  return (req, res, next) => {
    const roles = (req.user && req.user.roles) || [];
    if (!allowed.some((role) => roles.includes(role))) {
      return next(
        new ApiError(403, 'FORBIDDEN', 'You do not have permission to do that.')
      );
    }
    return next();
  };
}

// Register, favourites and reminders are for student accounts only. An organiser, approver or admin
// uses their own student account for those. Use after requireAuth.
function requireStudentOnly(req, res, next) {
  const roles = (req.user && req.user.roles) || [];
  if (roles.some((r) => ['organiser', 'approver', 'admin'].includes(r))) {
    return next(new ApiError(403, 'FORBIDDEN', 'Organiser, approver and admin accounts cannot do this. Use your student account.'));
  }
  return next();
}

// For the organisation check inside controllers (NFR-SEC-03).
// type is 'organiser' or 'approver'.
function hasAffiliation(user, organisationId, type) {
  return user.affiliations.some(
    (a) => String(a.organisationId) === String(organisationId) && a.type === type
  );
}

// IDs of all organisations the user is linked to with this type.
function affiliatedOrgIds(user, type) {
  return user.affiliations.filter((a) => a.type === type).map((a) => a.organisationId);
}

module.exports = { requireRole, requireStudentOnly, hasAffiliation, affiliatedOrgIds };
// What the Register button on Event details should do (Sprint 2 doc 8.3, S2-04 table).
// Returns { label, action, disabled }, where action is 'register', 'cancel' or null.

export function registerButtonState(event, now = new Date()) {
  const started = new Date(event.startAt) <= now;
  const mine = event.myRegistration && event.myRegistration.status === 'ACTIVE';
  if (!event.registrationRequired) return { label: 'Registration not required', action: null, disabled: true };
  if (event.status === 'CANCELLED') return { label: 'Unavailable', action: null, disabled: true };
  if (event.status !== 'APPROVED') return { label: 'Unavailable', action: null, disabled: true };
  if (!mine && started) return { label: 'Registration closed', action: null, disabled: true };
  if (mine && !started) return { label: 'Cancel Registration', action: 'cancel', disabled: false };
  if (mine && started) return { label: 'You are registered', action: null, disabled: true };
  if (event.seatsLeft === 0) return { label: 'Event full', action: null, disabled: true };
  return { label: 'Register', action: 'register', disabled: false };
}

// The small tag on an event row: "12 slots left", "Full" or "No sign-up required".
// Only for approved events that have not started. Returns null when there is nothing to show.
export function seatsTag(event, now = new Date()) {
  if (event.status !== 'APPROVED' || new Date(event.endAt) <= now) return null;
  if (!event.registrationRequired) return 'No sign-up required';
  if (event.seatsLeft === 0) return 'Full';
  if (event.seatsLeft != null) return `${event.seatsLeft} slot${event.seatsLeft === 1 ? '' : 's'} left`;
  return null;
}

// Plain-words messages for the new error codes (doc 8.1). Falls back to the server's message.
const MESSAGES = {
  EVENT_FULL: 'This event is now full.',
  ALREADY_REGISTERED: 'You are already registered.',
  EVENT_ALREADY_STARTED: 'This event has already started.',
  ALREADY_FINALISED: 'Attendance is already finished.',
  INVALID_REMINDER: 'That reminder time has already passed.',
};
export const friendlyError = (error) => MESSAGES[error && error.code] || (error && error.message) || 'Something went wrong. Please try again.';

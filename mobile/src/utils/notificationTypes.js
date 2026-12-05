// Plain names for the notification types the server uses (doc 6.4), for the admin screens.
export const NOTIFICATION_LABELS = {
  NEW_EVENT: 'New event',
  REGISTRATION_CONFIRMED: 'Registration confirmed',
  DECISION_APPROVED: 'Event approved',
  DECISION_REJECTED: 'Event rejected',
  DECISION_CHANGES: 'Changes requested',
  CANCELLED: 'Event cancelled',
  CERTIFICATE: 'Certificate',
  APPROVER_ALERT: 'Approver alert',
  VERIFY_CODE: 'Verification code',
  RESET_CODE: 'Password reset code',
};
export const labelFor = (type) => NOTIFICATION_LABELS[type] || type;

// Example values for the preview on the wording screen.
export const SAMPLE_VALUES = {
  title: 'Kaggle Night',
  date: 'Tue, 24 Nov 2026',
  time: '5:00 PM',
  venue: 'Building 12',
  organisation: 'DSS',
  comment: 'Looks good.',
  reason: 'Speaker unavailable',
  code: '482913',
};
export const PLACEHOLDER_NAMES = Object.keys(SAMPLE_VALUES);

// Same rule as the server: unknown or empty placeholders disappear.
export const renderTemplate = (text) =>
  String(text)
    .replace(/\{(\w+)\}/g, (m, name) => (SAMPLE_VALUES[name] == null ? '' : SAMPLE_VALUES[name]))
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.,])/g, '$1')
    .trim();

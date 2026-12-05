import { isUpcoming, nowInPakistan } from '../../utils/dates';

// Sample data shared by all mock files while EXPO_PUBLIC_USE_MOCKS=true.
// Organisations and venues come from Master Document 8.2 and 8.3. Event dates are
// relative to today, so there are always upcoming and past events to look at.
// The events here follow the visibility rules in Section 5.8, so a student never sees
// Pending, Changes Requested or Rejected events.

const at = (days, hour, minute = 0) =>
  nowInPakistan().add(days, 'day').hour(hour).minute(minute).second(0).millisecond(0).toISOString();

const org = (id, name, category, description) => ({ id, name, category, description, isActive: true });

export const ORGS = {
  dss: org('org-dss', 'Data Science Society', 'society', 'Workshops, talks and competitions on data, AI and analytics.'),
  ess: org('org-ess', 'Entrepreneurship Society', 'society', 'Startup talks, pitch nights and founder meetups for IBA students.'),
  pss: org('org-pss', 'Public Speaking Society', 'society', 'Practice sessions and clinics to build confidence in public speaking.'),
  dram: org('org-dram', 'Dramatics Society', 'society', 'Theatre, stage plays and drama workshops at IBA.'),
  smcs: org('org-smcs', 'SMCS', 'school', 'School of Mathematics and Computer Science.'),
  sess: org('org-sess', 'SESS', 'school', 'School of Economics and Social Sciences.'),
  sbs: org('org-sbs', 'SBS', 'school', 'School of Business Studies.'),
  cedir: org('org-cedir', 'CEDIR', 'department', 'Center for Entrepreneurship Development, Innovation and Research.'),
  ossie: org('org-ossie', 'OSSIE', 'department', 'Office of Student Societies, Initiatives and Events.'),
  library: org('org-library', 'Library', 'department', 'The IBA Library.'),
};
export const ORG_LIST = Object.values(ORGS);
export const findOrg = (id) => ORG_LIST.find((o) => o.id === id);

export const CATEGORIES = [
  { key: 'society', label: 'Societies' },
  { key: 'school', label: 'Schools' },
  { key: 'department', label: 'Departments' },
];

const venue = (id, name, location, capacity) => ({ id, name, location, capacity, isActive: true });
export const VENUES = [
  venue('v-aud1', 'Auditorium 1', 'Main building', 300),
  venue('v-sem2', 'Seminar Room 2', 'Academic block', 60),
  venue('v-lab3', 'Lab 3', 'Computer science block', 40),
  venue('v-b12', 'Room B-12', 'Block B', 120),
  venue('v-lawn', 'Lawn', 'Central campus', 500),
];
export const findVenue = (id) => VENUES.find((v) => v.id === id) || null;

// Names for the createdBy field (the real ids and names come from the server).
const CREATORS = {
  'u-dss': 'DSS Organiser',
  'u-multi': 'Multi Organiser',
  'u-smcs': 'SMCS Organiser',
  'u-cedir': 'CEDIR Organiser',
  'u-dual': 'Dual Test',
};

const blank = {
  description: '',
  isOnline: false,
  venueId: null,
  capacity: 50,
  registrationRequired: false,
  attendanceEnabled: false,
  speakerName: '',
  speakerDesignation: '',
  presenterName: '',
  thesisTitle: '',
  supervisorName: '',
  status: 'APPROVED',
  cancelledAfterApproval: false,
  cancellationReason: null,
};

const e = (id, orgKey, createdBy, fields) => ({
  ...blank,
  id,
  organisationId: ORGS[orgKey].id,
  createdBy,
  createdAt: at(-14, 10),
  ...fields,
});

export const events = [
  e('ev-1', 'dss', 'u-dss', {
    title: 'AI in Industry: Panel Talk',
    description: 'Industry leaders talk about how AI is used in real companies in Pakistan, followed by questions from the audience.',
    eventType: 'Guest Speaker Session',
    startAt: at(3, 17), endAt: at(3, 19),
    venueId: 'v-aud1', capacity: 120, registrationRequired: true,
    speakerName: 'Dr. Ayesha Raza', speakerDesignation: 'CTO, XYZ',
  }),
  e('ev-2', 'dss', 'u-dss', {
    title: 'Intro to Machine Learning Workshop',
    description: 'A hands-on beginner workshop. Bring your laptop.',
    eventType: 'Workshop',
    startAt: at(10, 14), endAt: at(10, 17),
    venueId: 'v-lab3', capacity: 40, registrationRequired: true,
  }),
  e('ev-3', 'dss', 'u-dss', {
    title: 'Kaggle Night',
    description: 'An evening of team problem solving on a Kaggle dataset.',
    eventType: 'Session',
    startAt: at(-5, 18), endAt: at(-5, 21),
    venueId: 'v-b12', capacity: 100, registrationRequired: true, attendanceEnabled: true,
  }),
  e('ev-4', 'dss', 'u-dss', {
    title: 'Python Bootcamp',
    description: 'A one day introduction to Python for data work.',
    eventType: 'Workshop',
    startAt: at(5, 10), endAt: at(5, 16),
    venueId: 'v-lab3', capacity: 40, registrationRequired: true,
    status: 'CANCELLED', cancelledAfterApproval: true,
    cancellationReason: 'The trainer is unavailable on this date.',
  }),
  // Not visible to students (Section 5.8). Organisers and approvers of DSS can see these.
  e('ev-5', 'dss', 'u-dss', {
    title: 'Hackathon Kickoff', eventType: 'Flagship Event',
    description: 'Kickoff for the annual 24 hour hackathon.',
    startAt: at(12, 10), endAt: at(12, 12), venueId: 'v-aud1', capacity: 200, status: 'PENDING',
  }),
  e('ev-6', 'dss', 'u-dss', {
    title: 'Data Viz Masterclass', eventType: 'Session',
    description: 'Storytelling with charts.',
    startAt: at(14, 15), endAt: at(14, 17), venueId: 'v-sem2', capacity: 50, status: 'CHANGES_REQUESTED',
  }),
  e('ev-7', 'dss', 'u-dss', {
    title: 'Open Mic Night', eventType: 'Other',
    description: 'Open stage for anyone.',
    startAt: at(9, 19), endAt: at(9, 21), venueId: 'v-lawn', capacity: 150, status: 'REJECTED',
  }),
  e('ev-8', 'ess', 'u-multi', {
    title: 'Startup Pitch Night',
    description: 'Student teams pitch their ideas to a panel of founders and investors.',
    eventType: 'Flagship Event',
    startAt: at(6, 18), endAt: at(6, 21),
    venueId: 'v-lawn', capacity: 300, registrationRequired: true,
  }),
  e('ev-9', 'pss', 'u-multi', {
    title: 'Public Speaking Clinic',
    description: 'Join from anywhere. Short talks, live feedback and tips.',
    eventType: 'Session',
    startAt: at(2, 20), endAt: at(2, 21),
    isOnline: true, capacity: 200, registrationRequired: true,
  }),
  e('ev-10', 'smcs', 'u-smcs', {
    title: 'Thesis Defence: Graph Neural Networks',
    description: 'Public defence of an MS thesis on graph neural networks.',
    eventType: 'Thesis Defence',
    startAt: at(4, 11), endAt: at(4, 12, 30),
    venueId: 'v-sem2', capacity: 40,
    presenterName: 'Hira Anwar', thesisTitle: 'Link Prediction with Graph Neural Networks', supervisorName: 'Dr. Imran Qureshi',
  }),
  e('ev-11', 'cedir', 'u-cedir', {
    title: "Book Launch: Pakistan's Digital Economy",
    description: 'Launch of a new book on the growth of Pakistan\'s digital economy, with a talk and a signing.',
    eventType: 'Book Launch',
    startAt: at(8, 16), endAt: at(8, 17, 30),
    venueId: 'v-aud1', capacity: 250,
    speakerName: 'Mr. Faisal Mehmood', speakerDesignation: 'Author and economist',
  }),
  e('ev-12', 'sbs', 'u-dual', {
    title: 'Case Competition Finals',
    description: 'The final round of the annual business case competition.',
    eventType: 'Other',
    startAt: at(-30, 10), endAt: at(-30, 15),
    venueId: 'v-b12', capacity: 100,
  }),
  // Pending events for the approver screens (queue, decisions, errors). Oldest submitted first.
  e('ev-13', 'ess', 'u-multi', {
    title: 'Founders Fireside Chat', eventType: 'Guest Speaker Session',
    description: 'A relaxed evening with two startup founders.',
    startAt: at(7, 15), endAt: at(7, 17), venueId: 'v-sem2', capacity: 50, status: 'PENDING', createdAt: at(-3, 10),
    speakerName: 'Mr. Bilal Sheikh', speakerDesignation: 'Founder, Karachi Labs',
  }),
  e('ev-14', 'pss', 'u-multi', {
    title: 'Inter-Society Debate Night', eventType: 'Session',
    description: 'Teams from four societies debate one motion.',
    startAt: at(11, 18), endAt: at(11, 20), venueId: 'v-b12', capacity: 100, status: 'PENDING', createdAt: at(-6, 12), registrationRequired: true,
  }),
  e('ev-15', 'dram', 'u-multi', {
    title: 'Drama Auditions', eventType: 'Other',
    description: 'Open auditions for this term\'s stage play.',
    startAt: at(13, 16), endAt: at(13, 18), venueId: 'v-lawn', capacity: 80, status: 'PENDING', createdAt: at(-4, 9),
  }),
  e('ev-16', 'smcs', 'u-smcs', {
    title: 'PhD Presentation: Federated Learning', eventType: 'PhD Presentation',
    description: 'Progress presentation of a PhD student.',
    startAt: at(9, 10), endAt: at(9, 11), venueId: 'v-lab3', capacity: 30, status: 'PENDING', createdAt: at(-2, 14),
    presenterName: 'Usman Tariq', thesisTitle: 'Federated Learning on Edge Devices', supervisorName: 'Dr. Sana Mir',
  }),
  e('ev-17', 'cedir', 'u-cedir', {
    title: 'Interview Skills Workshop', eventType: 'Workshop',
    description: 'Mock interviews and feedback for final year students.',
    startAt: at(15, 10), endAt: at(15, 13), venueId: 'v-b12', capacity: 60, status: 'PENDING', createdAt: at(-1, 11),
  }),
  e('ev-18', 'sbs', 'u-dual', {
    title: 'Business Plan Clinic', eventType: 'Workshop',
    description: 'Created by the dual-role test account, so that account cannot approve it (D4).',
    startAt: at(16, 14), endAt: at(16, 16), venueId: 'v-sem2', capacity: 40, status: 'PENDING', createdAt: at(-5, 15),
  }),
  e('ev-19', 'sbs', 'u-multi', {
    title: 'Finance Seminar', eventType: 'Session',
    description: 'A seminar on corporate finance careers.',
    startAt: at(17, 11), endAt: at(17, 12), venueId: 'v-sem2', capacity: 40, status: 'PENDING', createdAt: at(-4, 16),
  }),
  e('ev-20', 'ess', 'u-multi', {
    title: 'Pitch Practice Session', eventType: 'Session',
    description: 'Start time has passed, so Approve is refused (EVENT_ALREADY_STARTED). Use it to see that message.',
    startAt: at(-1, 9), endAt: at(-1, 23), venueId: 'v-b12', capacity: 30, status: 'PENDING', createdAt: at(-8, 9),
  }),
];

// Starting history for each event (FR-APR-08). Later screens add to these lists.
const person = (id, fullName) => ({ id, fullName });
function startingHistory(ev) {
  const maker = person(ev.createdBy, CREATORS[ev.createdBy] || 'Organiser');
  const entries = [
    { fromStatus: null, toStatus: 'PENDING', actor: maker, actorRole: 'organiser', comment: '', createdAt: ev.createdAt },
  ];
  const approver = person('u-oss', 'OSS Approver');
  if (ev.status === 'APPROVED' || (ev.status === 'CANCELLED' && ev.cancelledAfterApproval)) {
    entries.push({ fromStatus: 'PENDING', toStatus: 'APPROVED', actor: approver, actorRole: 'approver', comment: '', createdAt: at(-12, 9) });
  }
  if (ev.status === 'CANCELLED') {
    entries.push({ fromStatus: 'APPROVED', toStatus: 'CANCELLED', actor: maker, actorRole: 'organiser', comment: ev.cancellationReason || '', createdAt: at(-2, 15) });
  }
  if (ev.status === 'REJECTED') {
    entries.push({ fromStatus: 'PENDING', toStatus: 'REJECTED', actor: approver, actorRole: 'approver', comment: 'Another large event is already planned that evening.', createdAt: at(-10, 9) });
  }
  if (ev.status === 'CHANGES_REQUESTED') {
    entries.push({ fromStatus: 'PENDING', toStatus: 'CHANGES_REQUESTED', actor: approver, actorRole: 'approver', comment: 'Please add the speaker name and a clearer description.', createdAt: at(-9, 9) });
  }
  return entries;
}
events.forEach((ev) => {
  ev.history = startingHistory(ev);
});

// ---- Visibility rules (Master Document 5.8) ----
export const isPublic = (ev) =>
  ev.status === 'APPROVED' || (ev.status === 'CANCELLED' && ev.cancelledAfterApproval);

const linked = (user, organisationId, type) =>
  user.affiliations.some((a) => a.organisationId === organisationId && a.type === type);

export const canSeeHistory = (user, ev) =>
  user.roles.includes('admin') || linked(user, ev.organisationId, 'organiser') || linked(user, ev.organisationId, 'approver');

export const canSeeEvent = (user, ev) => isPublic(ev) || canSeeHistory(user, ev);

// ---- Event categories (Sprint 2, doc 6.14). Not the same as the organisation category. ----
export const EVENT_CATEGORIES = [
  { key: 'tech', name: 'Tech' },
  { key: 'business', name: 'Business' },
  { key: 'career', name: 'Career' },
  { key: 'academic', name: 'Academic' },
  { key: 'sports', name: 'Sports' },
  { key: 'cultural', name: 'Cultural' },
  { key: 'social-impact', name: 'Social Impact' },
  { key: 'health-and-wellbeing', name: 'Health and Wellbeing' },
];
// Which sample events carry which category keys (the rest have none).
const EVENT_CATEGORY_KEYS = {
  'ev-1': ['tech', 'career'],
  'ev-2': ['tech'],
  'ev-3': ['tech'],
  'ev-8': ['business', 'career'],
  'ev-9': ['career'],
  'ev-10': ['academic'],
  'ev-11': ['career', 'business'],
  'ev-13': ['cultural'],
  'ev-14': ['business', 'social-impact', 'health-and-wellbeing'],
};
export const setEventCategoryKeys = (eventId, keys) => {
  EVENT_CATEGORY_KEYS[eventId] = keys || [];
};
export const categoriesForEvent = (eventId) =>
  EVENT_CATEGORIES.filter((c) => (EVENT_CATEGORY_KEYS[eventId] || []).includes(c.key));

// ---- Follows and notifications (Sprint 2) ----
// follows: 'userId|organisationId' strings
export const follows = new Set(['u-stu1|org-dss']);
export const isFollowing = (userId, organisationId) => follows.has(`${userId}|${organisationId}`);

// { id, userId, type, title, body, eventId, readAt, createdAt }
export const notifications = [
  { id: 'n-1', userId: 'u-stu1', type: 'REGISTRATION_CONFIRMED', title: 'You are registered: AI in Industry: Panel Talk', body: 'You are registered for AI in Industry: Panel Talk. See you there!', eventId: 'ev-1', readAt: null, createdAt: at(-1, 12) },
  { id: 'n-2', userId: 'u-stu1', type: 'NEW_EVENT', title: 'New event: Intro to Machine Learning Workshop', body: 'Data Science Society has a new event: Intro to Machine Learning Workshop.', eventId: 'ev-2', readAt: at(-2, 9), createdAt: at(-3, 10) },
  { id: 'n-3', userId: 'u-dss', type: 'DECISION_APPROVED', title: 'Your event was approved: AI in Industry: Panel Talk', body: 'OSS Approver approved AI in Industry: Panel Talk.', eventId: 'ev-1', readAt: null, createdAt: at(-4, 15) },
];

// ---- Favourites and reminders (Sprint 2) ----
export const favourites = new Set(['u-stu1|ev-2']); // 'userId|eventId'
export const reminders = []; // { userId, eventId, offsetMinutes }

// ---- Registrations (Sprint 2, doc 6.2) ----
// { eventId, userId, status: 'ACTIVE' | 'CANCELLED', registeredAt, cancelledAt }
export const registrations = [
  { eventId: 'ev-1', userId: 'u-stu1', status: 'ACTIVE', registeredAt: at(-1, 12), cancelledAt: null },
  { eventId: 'ev-1', userId: 'u-stu2', status: 'ACTIVE', registeredAt: at(-1, 13), cancelledAt: null },
  { eventId: 'ev-3', userId: 'u-stu1', status: 'ACTIVE', registeredAt: at(-9, 10), cancelledAt: null },
  { eventId: 'ev-3', userId: 'u-stu2', status: 'ACTIVE', registeredAt: at(-9, 11), cancelledAt: null },
  { eventId: 'ev-2', userId: 'u-stu1', status: 'CANCELLED', registeredAt: at(-2, 9), cancelledAt: at(-1, 9) },
];
export const registeredCountFor = (eventId) =>
  registrations.filter((r) => r.eventId === eventId && r.status === 'ACTIVE').length;
export const findRegistration = (eventId, userId) =>
  registrations.find((r) => r.eventId === eventId && r.userId === userId) || null;
// Empty (null) when registration is not required.
export const seatsLeftFor = (ev) =>
  ev.registrationRequired && ev.capacity != null ? Math.max(0, ev.capacity - registeredCountFor(ev.id)) : null;

// Turn a stored event into the Event object from Section 6.1.
// Pass userId to get that user's myRegistration.
export function toEventObject(ev, { withHistory = false, userId = null } = {}) {
  const mine = userId ? findRegistration(ev.id, userId) : null;
  const organisation = findOrg(ev.organisationId);
  const place = ev.venueId ? findVenue(ev.venueId) : null;
  const result = {
    id: ev.id,
    organisationId: ev.organisationId,
    organisationName: organisation ? organisation.name : '',
    category: organisation ? organisation.category : '',
    title: ev.title,
    description: ev.description,
    eventType: ev.eventType,
    startAt: ev.startAt,
    endAt: ev.endAt,
    isOnline: ev.isOnline,
    venue: place ? { id: place.id, name: place.name, capacity: place.capacity } : null,
    capacity: ev.capacity,
    registrationRequired: ev.registrationRequired,
    registeredCount: registeredCountFor(ev.id),
    seatsLeft: seatsLeftFor(ev),
    myRegistration: mine ? { status: mine.status, registeredAt: mine.registeredAt } : null,
    isFavourite: userId ? favourites.has(`${userId}|${ev.id}`) : false,
    attendanceEnabled: ev.attendanceEnabled,
    eventCategories: categoriesForEvent(ev.id),
    speakerName: ev.speakerName,
    speakerDesignation: ev.speakerDesignation,
    presenterName: ev.presenterName,
    thesisTitle: ev.thesisTitle,
    supervisorName: ev.supervisorName,
    status: ev.status,
    cancelledAfterApproval: ev.cancelledAfterApproval,
    cancellationReason: ev.cancellationReason,
    createdBy: { id: ev.createdBy, fullName: CREATORS[ev.createdBy] || 'Organiser' },
    createdAt: ev.createdAt,
  };
  if (withHistory) result.history = ev.history;
  return result;
}

export const upcomingCountFor = (organisationId) =>
  events.filter((ev) => ev.organisationId === organisationId && ev.status === 'APPROVED' && isUpcoming(ev.endAt)).length;

// ---- Data for the event form and approvals (Master Document 5.9, 8.2) ----
export const EVENT_TYPES = {
  society: ['Flagship Event', 'Session', 'Workshop', 'Guest Speaker Session', 'Other'],
  school: ['Thesis Defence', 'PhD Presentation', 'Faculty Research Presentation', 'Faculty Talk', 'Training Bootcamp', 'Other'],
  department: ['Session', 'Workshop', 'Interview', 'Book Launch', 'Other'],
};

// Who approves for each organisation (used for the "Goes to" line on the review screen).
export const APPROVER_NAMES = {
  'org-dss': ['OSS Approver', 'OSS Approver Two'],
  'org-ess': ['OSS Approver', 'OSS Approver Two'],
  'org-pss': ['OSS Approver', 'OSS Approver Two'],
  'org-dram': ['OSS Approver', 'OSS Approver Two'],
  'org-smcs': ['SMCS Dean'],
  'org-sbs': ['Dual Test'],
  'org-cedir': ['CEDIR Head'],
};

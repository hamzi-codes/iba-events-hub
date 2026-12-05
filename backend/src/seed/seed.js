const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const {
  User, Organisation, Venue, Setting, Event, EventHistory,
  Registration, Certificate, Favourite, Reminder, Follow, Notification, EmailLog,
} = require('../models');
const { certificateNo } = require('../services/certificate');
const { SEED_CATEGORIES } = require('../services/eventCategories');

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const SAMPLE_EVENTS = args.includes('--sample-events');

// ---------- Section 5.9 and 8 data ----------

const DOMAINS = ['iba.edu.pk', 'khi.iba.edu.pk']; // decision D10

const EVENT_TYPES = {
  society: ['Flagship Event', 'Session', 'Workshop', 'Guest Speaker Session', 'Other'],
  school: [
    'Thesis Defence',
    'PhD Presentation',
    'Faculty Research Presentation',
    'Faculty Talk',
    'Training Bootcamp',
    'Other',
  ],
  department: ['Session', 'Workshop', 'Interview', 'Book Launch', 'Other'],
};

const VENUES = [
  { name: 'Auditorium 1', capacity: 300 },
  { name: 'Seminar Room 2', capacity: 60 },
  { name: 'Lab 3', capacity: 40 },
  { name: 'Room B-12', capacity: 120 },
  { name: 'Lawn', capacity: 500 },
];

const ORGANISATIONS = [
  { category: 'society', name: 'Data Science Society', description: '' },
  { category: 'society', name: 'Entrepreneurship Society', description: '' },
  { category: 'society', name: 'Public Speaking Society', description: '' },
  { category: 'society', name: 'Dramatics Society', description: '' },
  { category: 'school', name: 'SMCS', description: 'School of Mathematics and Computer Science' },
  { category: 'school', name: 'SESS', description: 'School of Economics and Social Sciences' },
  { category: 'school', name: 'SBS', description: 'School of Business Studies' },
  { category: 'department', name: 'CEDIR', description: '' },
  { category: 'department', name: 'OSSIE', description: '' },
  { category: 'department', name: 'Library', description: '' },
];

const SOCIETIES = ['Data Science Society', 'Entrepreneurship Society', 'Public Speaking Society', 'Dramatics Society'];
const D = '@iba.edu.pk';
const org = (name, type) => ({ name, type });

const ACCOUNTS = [
  { email: env.seedAdminEmail || `admin.test${D}`, fullName: 'Test Admin', roles: ['student', 'admin'], links: [] },
  { email: `student.test${D}`, fullName: 'Test Student', roles: ['student'], links: [] },
  { email: `student2.test${D}`, fullName: 'Test Student Two', roles: ['student'], links: [] },
  { email: `student3.test${D}`, fullName: 'Test Student Three', roles: ['student'], links: [] },
  { email: `student4.test${D}`, fullName: 'Test Student Four', roles: ['student'], links: [] },
  { email: `dss.organiser.test${D}`, fullName: 'DSS Organiser', roles: ['student', 'organiser'], links: [org('Data Science Society', 'organiser')] },
  {
    email: `multi.organiser.test${D}`,
    fullName: 'Multi Organiser',
    roles: ['student', 'organiser'],
    links: [org('Data Science Society', 'organiser'), org('Entrepreneurship Society', 'organiser')],
  },
  { email: `smcs.organiser.test${D}`, fullName: 'SMCS Organiser', roles: ['student', 'organiser'], links: [org('SMCS', 'organiser')] },
  { email: `cedir.organiser.test${D}`, fullName: 'CEDIR Organiser', roles: ['student', 'organiser'], links: [org('CEDIR', 'organiser')] },
  { email: `oss.approver.test${D}`, fullName: 'OSS Approver', roles: ['student', 'approver'], links: SOCIETIES.map((n) => org(n, 'approver')) },
  { email: `oss2.approver.test${D}`, fullName: 'OSS Approver Two', roles: ['student', 'approver'], links: SOCIETIES.map((n) => org(n, 'approver')) },
  { email: `smcs.dean.test${D}`, fullName: 'SMCS Dean', roles: ['student', 'approver'], links: [org('SMCS', 'approver')] },
  { email: `cedir.head.test${D}`, fullName: 'CEDIR Head', roles: ['student', 'approver'], links: [org('CEDIR', 'approver')] },
  {
    email: `dual.test${D}`,
    fullName: 'Dual Role Test',
    roles: ['student', 'organiser', 'approver'],
    links: [org('SBS', 'organiser'), org('SBS', 'approver')],
  },
];

// ---------- helpers ----------

// A time in Pakistan (UTC+5, no daylight saving), stored as a UTC Date.
function pkt(daysFromNow, hour, minute = 0) {
  const shifted = new Date(Date.now() + daysFromNow * 86400000 + 5 * 3600000);
  return new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate(), hour - 5, minute)
  );
}

// ---------- seeding steps ----------

async function reset() {
  if (env.nodeEnv === 'production') {
    throw new Error('Refusing to reset when NODE_ENV=production.');
  }
  console.log('RESET: clearing all collections (including real sign-ups)...');
  await Promise.all([
    User.deleteMany({}),
    Organisation.deleteMany({}),
    Venue.deleteMany({}),
    Setting.deleteMany({}),
    Event.deleteMany({}),
    Registration.deleteMany({}),
    Certificate.deleteMany({}),
    Favourite.deleteMany({}),
    Reminder.deleteMany({}),
    Follow.deleteMany({}),
    Notification.deleteMany({}),
    EmailLog.deleteMany({}),
    // eventHistory blocks deletes in the model (NFR-SEC-08), so this dev-only reset uses the raw driver.
    EventHistory.collection.deleteMany({}),
  ]);
}

async function seedSettings() {
  await Setting.updateOne(
    {},
    { $setOnInsert: { allowedEmailDomains: DOMAINS, eventTypes: EVENT_TYPES } },
    { upsert: true }
  );
  // C-10: $setOnInsert never adds a new field to settings that already exist, so
  // add the event categories separately. Only when the field is missing or empty,
  // so a re-run never duplicates categories or undoes an admin's renames.
  const res = await Setting.updateOne(
    { $or: [{ eventCategories: { $exists: false } }, { eventCategories: { $size: 0 } }] },
    { $set: { eventCategories: SEED_CATEGORIES } }
  );
  if (res.modifiedCount) console.log(`Event categories added to settings: ${SEED_CATEGORIES.length}`);
}

// A removed (inactive) category that stays on one past sample event, so the
// "removed categories are hidden" rule can be tested.
async function seedRemovedCategory() {
  await Setting.updateOne(
    { 'eventCategories.key': { $ne: 'robotics' } },
    { $push: { eventCategories: { key: 'robotics', name: 'Robotics', isActive: false } } }
  );
}

async function seedVenues() {
  for (const v of VENUES) {
    await Venue.updateOne(
      { name: v.name },
      { $setOnInsert: { capacity: v.capacity, location: '', isActive: true } },
      { upsert: true }
    );
  }
}

async function seedOrganisations() {
  for (const o of ORGANISATIONS) {
    await Organisation.updateOne(
      { category: o.category, name: o.name },
      { $setOnInsert: { description: o.description, isActive: true } },
      { upsert: true }
    );
  }
  const all = await Organisation.find();
  return Object.fromEntries(all.map((o) => [o.name, o]));
}

async function seedUsers(orgs) {
  const users = {};
  for (const a of ACCOUNTS) {
    const email = a.email.toLowerCase();
    const affiliations = a.links.map((l) => ({
      organisationId: orgs[l.name]._id,
      type: l.type,
    }));
    await User.updateOne(
      { email },
      {
        $set: {
          fullName: a.fullName,
          passwordHash: await bcrypt.hash(env.seedPassword, 10),
          roles: a.roles,
          affiliations,
          isVerified: true,
          isActive: true,
          failedLoginCount: 0,
          lockUntil: null,
          verifyCodeHash: null,
          verifyCodeExpiresAt: null,
          verifyResendCount: 0,
          verifyResendWindowStart: null,
        },
      },
      { upsert: true }
    );
    users[email] = await User.findOne({ email });
  }
  return users;
}

async function seedSampleEvents(orgs, venues, users) {
  const u = (prefix) => users[`${prefix}${D}`];
  const dss = u('dss.organiser.test');
  const multi = u('multi.organiser.test');
  const smcs = u('smcs.organiser.test');
  const cedir = u('cedir.organiser.test');
  const oss = u('oss.approver.test');
  const dean = u('smcs.dean.test');
  const head = u('cedir.head.test');

  const step = (from, to, by, role, comment = '') => ({ from, to, by, role, comment });

  const defs = [
    {
      title: 'AI in Industry: Panel Talk',
      eventCategories: ['tech', 'career'],
      org: 'Data Science Society', by: dss, eventType: 'Guest Speaker Session',
      start: pkt(5, 17), end: pkt(5, 19), venue: 'Auditorium 1', capacity: 120, registrationRequired: true,
      speakerName: 'Dr. Ayesha Raza', speakerDesignation: 'CTO, XYZ',
      description: 'A panel on how companies use AI in practice.',
      status: 'APPROVED',
      history: [step(null, 'PENDING', dss, 'organiser'), step('PENDING', 'APPROVED', oss, 'approver', 'Looks good.')],
    },
    {
      title: 'Startup Pitch Night',
      eventCategories: ['business', 'career'],
      org: 'Entrepreneurship Society', by: multi, eventType: 'Flagship Event',
      start: pkt(8, 18), end: pkt(8, 21), venue: 'Lawn', capacity: 400, registrationRequired: false,
      description: 'Student teams pitch their startup ideas to a panel of founders.',
      status: 'APPROVED',
      history: [step(null, 'PENDING', multi, 'organiser'), step('PENDING', 'APPROVED', oss, 'approver')],
    },
    {
      title: 'Python for Data Analysis Workshop',
      eventCategories: ['tech'],
      org: 'Data Science Society', by: dss, eventType: 'Workshop',
      start: pkt(4, 14), end: pkt(4, 16), venue: 'Lab 3', capacity: 35, registrationRequired: true,
      description: 'A hands-on workshop on pandas and plotting.',
      status: 'CANCELLED', cancelledAfterApproval: true, cancellationReason: 'The trainer is unavailable on this date.',
      history: [
        step(null, 'PENDING', dss, 'organiser'),
        step('PENDING', 'APPROVED', oss, 'approver'),
        step('APPROVED', 'CANCELLED', dss, 'organiser', 'The trainer is unavailable on this date.'),
      ],
    },
    {
      title: 'Data Hackathon Briefing',
      eventCategories: ['tech', 'robotics'],
      org: 'Data Science Society', by: dss, eventType: 'Session',
      start: pkt(-10, 15), end: pkt(-10, 16), venue: 'Room B-12', capacity: 100, registrationRequired: false,
      description: 'Briefing for all hackathon participants (past event for testing the Past tab).',
      status: 'APPROVED',
      history: [step(null, 'PENDING', dss, 'organiser'), step('PENDING', 'APPROVED', oss, 'approver')],
    },
    {
      title: 'Networking Mixer',
      eventCategories: ['business', 'social-impact'],
      org: 'Entrepreneurship Society', by: multi, eventType: 'Session',
      start: pkt(6, 17), end: pkt(6, 19), venue: 'Room B-12', capacity: 80, registrationRequired: false,
      description: 'An informal evening to meet alumni founders.',
      status: 'REJECTED',
      history: [
        step(null, 'PENDING', multi, 'organiser'),
        step('PENDING', 'REJECTED', oss, 'approver', 'The date clashes with the university fair. Please choose another week.'),
      ],
    },
    {
      title: 'MS Thesis Defence: Graph Neural Networks',
      eventCategories: ['academic'],
      org: 'SMCS', by: smcs, eventType: 'Thesis Defence',
      start: pkt(3, 11), end: pkt(3, 12), venue: 'Seminar Room 2', capacity: 30, registrationRequired: false,
      presenterName: 'Hira Khan', thesisTitle: 'Graph Neural Networks for Fraud Detection', supervisorName: 'Dr. Imran Ali',
      description: 'Public defence of an MS thesis.',
      status: 'PENDING',
      history: [step(null, 'PENDING', smcs, 'organiser')],
    },
    {
      title: 'Faculty Talk: Research Trends in AI',
      // no eventCategories on purpose: the untagged case (shows only under All)
      org: 'SMCS', by: smcs, eventType: 'Faculty Talk',
      start: pkt(7, 15), end: pkt(7, 16, 30), venue: null, isOnline: true, capacity: 150, registrationRequired: true,
      speakerName: 'Dr. Sana Malik', speakerDesignation: 'Associate Professor, SMCS',
      description: 'An online talk on current research directions.',
      status: 'APPROVED',
      history: [step(null, 'PENDING', smcs, 'organiser'), step('PENDING', 'APPROVED', dean, 'approver')],
    },
    {
      title: 'Career Skills Workshop',
      eventCategories: ['career'],
      org: 'CEDIR', by: cedir, eventType: 'Workshop',
      start: pkt(9, 10), end: pkt(9, 12), venue: 'Room B-12', capacity: 60, registrationRequired: true,
      description: 'CV writing and interview basics.',
      status: 'CHANGES_REQUESTED',
      history: [
        step(null, 'PENDING', cedir, 'organiser'),
        step('PENDING', 'CHANGES_REQUESTED', head, 'approver', 'Please add the trainer name to the description and confirm the capacity.'),
      ],
    },
    {
      title: 'Book Launch: Voices of Karachi',
      org: 'CEDIR', by: cedir, eventType: 'Book Launch',
      start: pkt(11, 16), end: pkt(11, 18), venue: 'Seminar Room 2', capacity: 50, registrationRequired: false,
      speakerName: 'Fatima Zaidi', speakerDesignation: 'Author',
      description: 'Launch of a collection of essays about life in Karachi.',
      eventCategories: ['cultural', 'academic'],
      status: 'APPROVED',
      history: [step(null, 'PENDING', cedir, 'organiser'), step('PENDING', 'APPROVED', head, 'approver')],
    },
    {
      title: 'Campus Wellbeing Week',
      org: 'CEDIR', by: cedir, eventType: 'Session',
      start: pkt(12, 10), end: pkt(12, 13), venue: 'Lawn', capacity: 200, registrationRequired: false,
      description: 'Fitness, counselling stalls and a charity run (an event with three categories).',
      eventCategories: ['health-and-wellbeing', 'sports', 'social-impact'],
      status: 'APPROVED',
      history: [step(null, 'PENDING', cedir, 'organiser'), step('PENDING', 'APPROVED', head, 'approver')],
    },
  ];

  let created = 0;
  for (const d of defs) {
    const organisationId = orgs[d.org]._id;
    const existing = await Event.findOne({ title: d.title, organisationId }).select('_id');
    if (existing) {
      // Existing sample events get their categories once, only if the field is missing
      if (d.eventCategories) {
        await Event.updateOne({ _id: existing._id, eventCategories: { $exists: false } }, { $set: { eventCategories: d.eventCategories } });
      }
      continue;
    }

    const event = await Event.create({
      organisationId,
      createdBy: d.by._id,
      title: d.title,
      description: d.description,
      eventType: d.eventType,
      startAt: d.start,
      endAt: d.end,
      venueId: d.venue ? venues[d.venue]._id : null,
      isOnline: Boolean(d.isOnline),
      capacity: d.capacity,
      registrationRequired: d.registrationRequired,
      eventCategories: d.eventCategories || [],
      speakerName: d.speakerName || '',
      speakerDesignation: d.speakerDesignation || '',
      presenterName: d.presenterName || '',
      thesisTitle: d.thesisTitle || '',
      supervisorName: d.supervisorName || '',
      status: d.status,
      cancelledAfterApproval: Boolean(d.cancelledAfterApproval),
      cancellationReason: d.cancellationReason || null,
    });

    for (const h of d.history) {
      await EventHistory.create({
        eventId: event._id,
        fromStatus: h.from,
        toStatus: h.to,
        actorId: h.by._id,
        actorRole: h.role,
        comment: h.comment,
      });
    }
    created += 1;
  }
  console.log(`Sample events created this run: ${created} (existing ones were skipped)`);
}


// Events for trying registration, attendance and certificates (doc 9.1). Times are relative
// to now, so a re-run always gives an event that started 30 minutes ago. Safe to repeat.
async function seedRegistrationDemos(orgs, venues, users) {
  const u = (prefix) => users[`${prefix}${D}`];
  const dss = u('dss.organiser.test');
  const oss = u('oss.approver.test');
  const s1 = u('student.test');
  const s2 = u('student2.test');
  const s3 = u('student3.test');
  const s4 = u('student4.test');
  const dssOrg = orgs['Data Science Society']._id;
  const hours = (h) => new Date(Date.now() + h * 3600000);

  const defs = [
    {
      title: 'Demo: Registration, 2 of 3 seats taken',
      start: pkt(14, 15), end: pkt(14, 17), venue: 'Seminar Room 2', capacity: 3,
      registrationRequired: true, eventCategories: ['tech'],
      active: [s1, s2], cancelled: [],
    },
    {
      title: 'Demo: Registration, event full',
      start: pkt(14, 11), end: pkt(14, 13), venue: 'Lab 3', capacity: 3,
      registrationRequired: true, eventCategories: ['tech'],
      active: [s1, s2, s3], cancelled: [],
    },
    {
      title: 'Demo: No registration needed',
      start: pkt(15, 15), end: pkt(15, 17), venue: 'Room B-12', capacity: 100,
      registrationRequired: false, eventCategories: [],
      active: [], cancelled: [],
    },
    {
      title: 'Demo: Attendance, started 30 minutes ago',
      start: hours(-0.5), end: hours(2), venue: 'Auditorium 1', capacity: 50,
      registrationRequired: true, attendanceEnabled: true, eventCategories: ['career'],
      active: [s1, s2, s3, s4], cancelled: [u('multi.organiser.test')],
    },
    {
      title: 'Demo: Finished event with certificates',
      start: pkt(-5, 10), end: pkt(-5, 12), venue: 'Lawn', capacity: 50,
      registrationRequired: true, attendanceEnabled: true, finalised: true, eventCategories: ['academic'],
      active: [s1, s2, s3], present: [s1, s2], cancelled: [],
    },
  ];

  let created = 0;
  for (const d of defs) {
    let event = await Event.findOne({ title: d.title, organisationId: dssOrg });
    if (event) continue;
    event = await Event.create({
      organisationId: dssOrg,
      createdBy: dss._id,
      title: d.title,
      description: 'Sample event for testing Sprint 2 (registration, attendance and certificates).',
      eventType: 'Session',
      startAt: d.start,
      endAt: d.end,
      venueId: venues[d.venue]._id,
      capacity: d.capacity,
      registrationRequired: d.registrationRequired,
      attendanceEnabled: Boolean(d.attendanceEnabled),
      attendanceFinalised: Boolean(d.finalised),
      attendanceFinalisedAt: d.finalised ? new Date() : null,
      eventCategories: d.eventCategories,
      status: 'APPROVED',
    });
    for (const [from, to, by, role] of [[null, 'PENDING', dss, 'organiser'], ['PENDING', 'APPROVED', oss, 'approver']]) {
      await EventHistory.create({ eventId: event._id, fromStatus: from, toStatus: to, actorId: by._id, actorRole: role, comment: '' });
    }
    for (const user of d.active) {
      const present = (d.present || []).some((p) => String(p._id) === String(user._id));
      await Registration.create({ eventId: event._id, userId: user._id, status: 'ACTIVE', attended: present });
    }
    for (const user of d.cancelled) {
      await Registration.create({ eventId: event._id, userId: user._id, status: 'CANCELLED', cancelledAt: new Date() });
    }
    if (d.finalised) {
      for (const user of d.present) {
        const _id = new mongoose.Types.ObjectId();
        const issuedAt = new Date();
        await Certificate.create({ _id, eventId: event._id, userId: user._id, certificateNo: certificateNo(issuedAt, _id), issuedAt, emailStatus: 'SENT' });
      }
    }
    created += 1;
  }

  // registeredCount must match the ACTIVE registrations (doc 6.2). Set it for every event.
  const counts = await Registration.aggregate([{ $match: { status: 'ACTIVE' } }, { $group: { _id: '$eventId', n: { $sum: 1 } } }]);
  for (const c of counts) await Event.updateOne({ _id: c._id }, { $set: { registeredCount: c.n } });
  console.log(`Registration demo events created this run: ${created}`);
}

// ---------- main ----------

async function main() {
  if (!env.seedPassword || env.seedPassword.length < 8) {
    console.error('SEED_PASSWORD is missing or shorter than 8 characters. Set it in backend/.env (for example Test@1234).');
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri);
  console.log('MongoDB connected');

  if (RESET) await reset();

  await seedSettings();
  await seedVenues();
  const orgs = await seedOrganisations();
  const users = await seedUsers(orgs);

  if (SAMPLE_EVENTS) {
    const venueDocs = await Venue.find();
    const venues = Object.fromEntries(venueDocs.map((v) => [v.name, v]));
    await seedRemovedCategory();
    await seedSampleEvents(orgs, venues, users);
    await seedRegistrationDemos(orgs, venues, users);
  }

  console.log('--- Totals in the database ---');
  console.log('Settings      :', await Setting.countDocuments());
  console.log('Venues        :', await Venue.countDocuments());
  console.log('Organisations :', await Organisation.countDocuments());
  console.log('Users         :', await User.countDocuments());
  console.log('Events        :', await Event.countDocuments());
  console.log('Event history :', await EventHistory.countDocuments());
  console.log('Registrations :', await Registration.countDocuments());
  console.log('Certificates  :', await Certificate.countDocuments());
  console.log('Test accounts use the password from SEED_PASSWORD in backend/.env');

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
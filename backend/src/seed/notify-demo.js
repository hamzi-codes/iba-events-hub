// Development helper: fires the notify functions on a seeded event so you can see
// the in-app notices and emails without waiting for Danial's approve code.
//   npm run notify-demo
// It never runs when NODE_ENV=production.
const mongoose = require('mongoose');
const env = require('../config/env');
const { Event, User, Follow } = require('../models');
const notify = require('../services/notify');

(async () => {
  if (env.nodeEnv === 'production') throw new Error('Refusing to run when NODE_ENV=production.');
  await mongoose.connect(env.mongoUri);
  const event = await Event.findOne({ status: 'APPROVED' }).sort({ startAt: 1 });
  if (!event) throw new Error('No APPROVED event found. Run: npm run seed -- --sample-events');
  const student = await User.findOne({ email: 'student.test@iba.edu.pk' });
  await Follow.updateOne(
    { userId: student._id, organisationId: event.organisationId },
    { $setOnInsert: { userId: student._id, organisationId: event.organisationId } },
    { upsert: true }
  );
  console.log(`Event: ${event.title}. student.test@iba.edu.pk now follows its organisation.`);
  await notify.notifyEventPublished(event);
  await notify.notifyRegistrationConfirmed(student._id, event);
  await notify.notifyDecision(event, 'CHANGES_REQUESTED', 'Please add a poster.');
  console.log('Done. Log in as student.test@iba.edu.pk and call GET /notifications.');
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

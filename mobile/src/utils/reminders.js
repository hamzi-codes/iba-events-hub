import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { getMyReminders } from '../api/engagement';

// Local reminders (D23, doc 6.8). The server stores the reminder times; the phone schedules a
// local notification for each one, so no scheduler is needed on the server. When the app opens
// we load /my/reminders, cancel local notifications that are no longer in the list (including
// events cancelled by the organiser) and schedule the missing ones.
// If this does not work in Expo Go on your phone, the reminders still show inside the app and
// the problem goes into docs/deviations.md.
const PREFIX = 'reminder:';
const supported = Platform.OS !== 'web';

if (supported) {
  // Show the notification even while the app is open.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function ensureNotificationPermission() {
  if (!supported) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return Boolean(asked.granted);
  } catch {
    return false;
  }
}

const labelFor = (offset) => (offset === 1440 ? 'tomorrow' : offset === 60 ? 'in 1 hour' : `in ${offset} minutes`);

// Make the phone's scheduled notifications match the server's list.
export async function syncLocalReminders() {
  if (!supported) return { ok: false, reason: 'web' };
  try {
    const list = await getMyReminders();
    const wanted = new Map();
    list.forEach((r) =>
      r.offsets.forEach((offset) => {
        const when = new Date(new Date(r.startAt).getTime() - offset * 60000);
        if (when.getTime() > Date.now()) wanted.set(`${PREFIX}${r.eventId}:${offset}`, { r, offset, when });
      })
    );
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const have = new Set();
    for (const n of scheduled) {
      if (!String(n.identifier).startsWith(PREFIX)) continue;
      if (wanted.has(n.identifier)) have.add(n.identifier);
      else await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
    for (const [identifier, { r, offset, when }] of wanted) {
      if (have.has(identifier)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: { title: r.title, body: `Starts ${labelFor(offset)}.`, data: { eventId: r.eventId } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      });
    }
    return { ok: true };
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('Could not sync reminders:', error && error.message);
    return { ok: false, reason: 'error' };
  }
}

// On log out the next person must not get this person's reminders.
export async function clearLocalReminders() {
  if (!supported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Nothing was scheduled.
  }
}

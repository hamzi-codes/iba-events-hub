import { Platform } from 'react-native';

// Add to my calendar (FR-ENG-03). Opens the phone's own "new event" screen, filled in, so the
// person confirms it there. If the phone refuses (or this is a web preview) we return a plain message.
export async function addEventToPhoneCalendar(event) {
  if (Platform.OS === 'web') return { ok: false, message: 'Adding to the calendar works on a phone, not in the browser.' };
  try {
    const Calendar = require('expo-calendar/legacy');
    const result = await Calendar.createEventInCalendarAsync({
      title: event.title,
      startDate: new Date(event.startAt),
      endDate: new Date(event.endAt),
      location: event.isOnline ? 'Online' : event.venue?.name || undefined,
      notes: event.description || undefined,
    });
    if (result && result.action === 'canceled') return { ok: false, message: null };
    return { ok: true, message: 'Added to your calendar.' };
  } catch {
    return { ok: false, message: 'We could not open your calendar. Allow calendar access for this app in your phone settings and try again.' };
  }
}

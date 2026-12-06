import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Button, IconButton, Text, useTheme } from 'react-native-paper';

import { addFavourite, getMyReminders, removeFavourite } from '../../api/engagement';
import { getEvent } from '../../api/events';
import { cancelRegistration, registerForEvent } from '../../api/registrations';
import CategoryChips from '../../components/CategoryChips';
import ErrorBanner from '../../components/ErrorBanner';
import ReminderSheet from '../../components/ReminderSheet';
import SeatsBar from '../../components/SeatsBar';
import LoadingView from '../../components/LoadingView';
import ScreenHeader from '../../components/ScreenHeader';
import StatusPill from '../../components/StatusPill';
import useLoad from '../../hooks/useLoad';
import { formatDay, formatTime } from '../../utils/dates';
import { useAuth } from '../../context/AuthContext';
import { isStudentOnly } from '../../navigation/roleHome';
import { friendlyError, registerButtonState } from '../../utils/eventState';
import { useOffline } from '../../utils/offlineCache';
import { addEventToPhoneCalendar } from '../../utils/phoneCalendar';
import CoverArt, { coverKind } from '../../components/CoverArt';
import { fonts, palette } from '../../theme/theme';

// Screen 8: Event details (BRW-05, 06). GET /events/:id.
// Title, organiser, type, date, start and end, venue, capacity, speaker (only if present),
// description, and a Cancelled label. The heart, Register, Add to Calendar and Remind me
// are Sprint 2. Sprint 1 shows Capacity, not seats left (decision D12).
function InfoRow({ label, value, testID }) {
  const theme = useTheme();
  return (
    <View style={styles.row} testID={testID}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export default function EventDetailsScreen({ navigation, route }) {
  const theme = useTheme();
  const { eventId } = route.params;
  const { user } = useAuth();
  const studentOnly = isStudentOnly(user); // others only view the event
  const { data: event, error, loading, refreshing, reload, refresh } = useLoad(() => getEvent(eventId), [eventId]);

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const { offline } = useOffline(); // actions that need the internet are disabled with a reason (S2-24)
  const [sheetOpen, setSheetOpen] = useState(false);
  const [offsets, setOffsets] = useState([]);
  const [info, setInfo] = useState(null);

  // Heart: PUT or DELETE /events/:id/favourite, then load the event again.
  async function toggleFavourite() {
    setActionError(null);
    try {
      if (event.isFavourite) await removeFavourite(eventId);
      else await addFavourite(eventId);
    } catch (e) {
      setActionError(friendlyError(e));
    } finally {
      refresh();
    }
  }

  async function openReminders() {
    setInfo(null);
    try {
      const all = await getMyReminders();
      const mine = all.find((r) => r.eventId === eventId);
      setOffsets(mine ? mine.offsets : []);
    } catch (e) {
      setOffsets([]);
    }
    setSheetOpen(true);
  }

  async function addToCalendar() {
    setInfo(null);
    setActionError(null);
    try {
      const result = await addEventToPhoneCalendar(event);
      if (result.ok) setInfo(result.message);
      else if (result.message) setActionError(result.message);
    } catch (e) {
      setActionError('Could not add this event to your calendar.');
    }
  }

  // Register or cancel, then load the event again so seats and the button are right.
  async function handleRegister(action) {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      if (action === 'register') await registerForEvent(eventId);
      else await cancelRegistration(eventId);
    } catch (e) {
      setActionError(friendlyError(e)); // e.g. "This event is now full."
    } finally {
      setBusy(false);
      refresh();
    }
  }

  const button = event ? registerButtonState(event) : null;
  const speaker = event && event.speakerName ? [event.speakerName, event.speakerDesignation].filter(Boolean).join(', ') : null;

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Event" onBack={() => navigation.goBack()} />
      {loading ? (
        <LoadingView message="Loading event" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        >
          <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="event-error" />
          {event ? (
            <>
              <CoverArt kind={coverKind(event.eventCategories)} radius={20} style={styles.image} />
              {event.status !== 'APPROVED' ? (
                <View style={styles.pill}>
                  <StatusPill status={event.status} testID="event-status" />
                </View>
              ) : null}
              <View style={styles.titleRow}>
                <Text variant="titleLarge" style={[styles.title, styles.flex]} testID="event-title">
                  {event.title}
                </Text>
                {studentOnly ? (
                <IconButton
                  icon={event.isFavourite ? 'heart' : 'heart-outline'}
                  iconColor={event.isFavourite ? theme.colors.error : undefined}
                  onPress={toggleFavourite}
                  disabled={offline}
                  accessibilityLabel={event.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
                  testID="favourite-button"
                />
                ) : null}
              </View>
              <InfoRow label="Organiser" value={event.organisationName} />
              <InfoRow label="Type" value={event.eventType} />
              {event.eventCategories && event.eventCategories.length > 0 ? (
                <View style={styles.row}>
                  <Text style={styles.label}>Category</Text>
                  <View style={styles.value}>
                    <CategoryChips
                      categories={event.eventCategories}
                      onPress={(c) => navigation.navigate('CategoryEvents', { key: c.key, name: c.name })}
                      testID="event-categories"
                    />
                  </View>
                </View>
              ) : null}
              <InfoRow label="Date" value={`${formatDay(event.startAt)} · ${formatTime(event.startAt)} - ${formatTime(event.endAt)}`} />
              <InfoRow label="Venue" value={event.isOnline ? 'Online' : event.venue?.name || ''} />
              <InfoRow label="Capacity" value={event.capacity != null ? String(event.capacity) : ''} />
              {event.registrationRequired && event.seatsLeft != null ? (
                <InfoRow label="Seats left" value={`${event.seatsLeft} of ${event.capacity}`} testID="event-seats-left" />
              ) : null}
              {event.registrationRequired && event.seatsLeft != null ? (
                <View style={styles.seatsBar}>
                  <SeatsBar event={event} testID="event-seats-bar" />
                </View>
              ) : null}
              {speaker ? <InfoRow label="Speaker" value={speaker} testID="event-speaker" /> : null}
              {event.presenterName ? <InfoRow label="Presenter" value={event.presenterName} /> : null}
              {event.thesisTitle ? <InfoRow label="Thesis" value={event.thesisTitle} /> : null}
              {event.supervisorName ? <InfoRow label="Supervisor" value={event.supervisorName} /> : null}
              {studentOnly ? (
                <>
              <ErrorBanner message={actionError} testID="register-error" />
              {info ? <Text style={styles.info} testID="event-info">{info}</Text> : null}
              <Button
                mode={button.action === 'register' ? 'contained' : 'outlined'}
                buttonColor={button.action === 'register' ? palette.accent : undefined}
                textColor={button.action === 'register' ? palette.onAccent : palette.primary}
                labelStyle={styles.registerLabel}
                onPress={() => handleRegister(button.action)}
                disabled={button.disabled || busy || offline}
                loading={busy}
                style={styles.registerButton}
                contentStyle={styles.registerContent}
                testID="register-button"
              >
                {button.label}
              </Button>
              {offline ? <Text style={styles.info} testID="offline-reason">No internet. Register and cancel need a connection.</Text> : null}
                </>
              ) : null}
              {studentOnly && event.status === 'APPROVED' && new Date(event.startAt) > new Date() ? (
                <View style={styles.actions}>
                  <Button mode="outlined" icon="bell-outline" onPress={openReminders} style={styles.flex} testID="remind-button">
                    Remind me
                  </Button>
                  <Button mode="outlined" icon="calendar-plus" onPress={addToCalendar} style={[styles.flex, styles.gap]} testID="calendar-button">
                    Add to calendar
                  </Button>
                </View>
              ) : null}
              {event.description ? (
                <View style={styles.descriptionBox}>
                  <Text style={styles.descriptionLabel}>Description</Text>
                  <Text>{event.description}</Text>
                </View>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      )}
      <ReminderSheet
        visible={sheetOpen}
        eventId={eventId}
        initial={offsets}
        onDismiss={() => setSheetOpen(false)}
        onSaved={(saved) => {
          setOffsets(saved);
          setInfo(saved.length ? 'Reminders saved.' : 'Reminders removed.');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  image: { height: 150, marginBottom: 14 },
  pill: { marginBottom: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  title: { fontFamily: fonts.headingBold, color: palette.primaryDark, marginTop: 6 },
  info: { color: palette.success, marginTop: 8 },
  actions: { flexDirection: 'row', marginTop: 10 },
  gap: { marginLeft: 8 },
  row: { flexDirection: 'row', paddingVertical: 5 },
  label: { width: 96, color: palette.textMuted, fontFamily: fonts.medium },
  value: { flex: 1 },
  seatsBar: { marginLeft: 96, marginTop: 2, marginBottom: 4 },
  registerButton: { marginTop: 16 },
  registerContent: { height: 48 },
  registerLabel: { fontFamily: fonts.semibold, fontSize: 16 },
  descriptionBox: { marginTop: 16, backgroundColor: palette.surface, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: palette.outlineSoft },
  descriptionLabel: { fontFamily: fonts.heading, color: palette.primaryDark, marginBottom: 4 },
});

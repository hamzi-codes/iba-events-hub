import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Appbar, Button, Text, useTheme } from 'react-native-paper';

import { getMyCertificates } from '../../api/attendance';
import { getMyFavourites } from '../../api/engagement';
import { downloadCertificate } from '../../utils/certificateFile';
import { formatDay } from '../../utils/dates';

import { cancelRegistration, getMyRegistrations } from '../../api/registrations';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import EventCard from '../../components/EventCard';
import LoadingView from '../../components/LoadingView';
import SegmentTabs from '../../components/SegmentTabs';
import useLoad from '../../hooks/useLoad';
import { friendlyError } from '../../utils/eventState';
import { fonts, palette } from '../../theme/theme';

// S2-06: My events > Registrations (FR-REG-04). GET /my/registrations?when=upcoming|past.
// Each row shows a chip Registered or Cancelled. An upcoming registered event has
// "Cancel Selected Registration". S2-07 Favourites and S2-08 Certificates are the other two tabs.
const WHEN = [
  { key: 'upcoming', label: 'Upcoming', empty: 'You have no upcoming registrations yet.' },
  { key: 'past', label: 'Past', empty: 'No past registrations to show.' },
];

function StatusChip({ status }) {
  const theme = useTheme();
  const active = status === 'ACTIVE';
  return (
    <Text
      style={[styles.chip, { backgroundColor: active ? palette.successSoft : '#EAEEF5', color: active ? '#0B6558' : '#3A4660' }]}
      testID="registration-chip"
    >
      {active ? 'Registered' : 'Cancelled'}
    </Text>
  );
}

function RegistrationsPanel({ navigation }) {
  const theme = useTheme();
  const [when, setWhen] = useState('upcoming');
  const { data, error, loading, refreshing, reload, refresh } = useLoad(() => getMyRegistrations({ when }), [when]);
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  const current = WHEN.find((w) => w.key === when);

  async function confirmCancel() {
    setBusy(true);
    setCancelError(null);
    try {
      await cancelRegistration(toCancel.id);
      setToCancel(null);
      refresh();
    } catch (e) {
      setCancelError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.flex}>
      <FlatList
        data={loading ? [] : data || []}
        keyExtractor={(item) => item.event.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={
          <View>
            <SegmentTabs options={WHEN} value={when} onChange={setWhen} testIDPrefix="registrations-tab" />
            <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="registrations-error" />
          </View>
        }
        ListEmptyComponent={
          loading ? <LoadingView message="Loading your events" /> : error ? null : <EmptyState message={current.empty} testID="registrations-empty" />
        }
        renderItem={({ item }) => {
          const cancellable = when === 'upcoming' && item.registration.status === 'ACTIVE' && new Date(item.event.startAt) > new Date();
          return (
            <View>
              <EventCard
                event={item.event}
                right={<StatusChip status={item.registration.status} />}
                onPress={() => navigation.navigate('EventDetails', { eventId: item.event.id })}
                testID={`registration-card-${item.event.id}`}
              />
              {cancellable ? (
                <Button
                  compact
                  textColor={theme.colors.error}
                  onPress={() => {
                    setCancelError(null);
                    setToCancel(item.event);
                  }}
                  style={styles.cancel}
                  testID={`cancel-registration-${item.event.id}`}
                >
                  Cancel Selected Registration
                </Button>
              ) : null}
            </View>
          );
        }}
      />
      <ConfirmDialog
        visible={Boolean(toCancel)}
        title="Cancel your registration?"
        message={toCancel ? `You will give up your seat for ${toCancel.title}.` : ''}
        confirmLabel="Cancel Registration"
        cancelLabel="Keep it"
        busy={busy}
        error={cancelError}
        onConfirm={confirmCancel}
        onDismiss={() => setToCancel(null)}
      />
    </View>
  );
}

function FavouritesPanel({ navigation }) {
  const [when, setWhen] = useState('upcoming');
  const { data, error, loading, refreshing, reload, refresh } = useLoad(getMyFavourites, []);
  const list = data ? data[when] : [];
  const empty = when === 'upcoming' ? 'No upcoming favourites. Tap the heart on an event to save it here.' : 'No past favourites.';
  return (
    <FlatList
      data={loading ? [] : list}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListHeaderComponent={
        <View>
          <SegmentTabs options={WHEN} value={when} onChange={setWhen} testIDPrefix="favourites-tab" />
          <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="favourites-error" />
        </View>
      }
      ListEmptyComponent={loading ? <LoadingView message="Loading favourites" /> : error ? null : <EmptyState message={empty} testID="favourites-empty" />}
      renderItem={({ item }) => (
        <EventCard event={item} onPress={() => navigation.navigate('EventDetails', { eventId: item.id })} testID={`favourite-card-${item.id}`} />
      )}
    />
  );
}

function CertificatesPanel() {
  const theme = useTheme();
  const { data, error, loading, refreshing, reload, refresh } = useLoad(getMyCertificates, []);
  const [busyId, setBusyId] = useState(null);
  const [problem, setProblem] = useState(null);

  async function open(cert) {
    setBusyId(cert.eventId);
    setProblem(null);
    const result = await downloadCertificate(cert);
    if (!result.ok && result.message) setProblem(result.message);
    setBusyId(null);
  }

  return (
    <FlatList
      data={loading ? [] : data || []}
      keyExtractor={(item) => item.eventId}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListHeaderComponent={
        <View>
          <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="certificates-error" />
          <ErrorBanner message={problem} testID="certificate-problem" />
        </View>
      }
      ListEmptyComponent={
        loading ? <LoadingView message="Loading certificates" /> : error ? null : <EmptyState icon="certificate-outline" message="You have no certificates yet. They arrive after an organiser finishes attendance." testID="certificates-empty" />
      }
      renderItem={({ item }) => (
        <View style={[styles.certRow, { borderColor: theme.colors.outline }]} testID={`certificate-${item.eventId}`}>
          <View style={styles.flex}>
            <Text style={styles.certTitle}>{item.title}</Text>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>{formatDay(item.eventDate)}</Text>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>{item.certificateNo}</Text>
          </View>
          <Button compact mode="outlined" icon="download" loading={busyId === item.eventId} disabled={busyId !== null} onPress={() => open(item)} testID={`download-${item.eventId}`}>
            Download
          </Button>
        </View>
      )}
    />
  );
}

const SECTIONS = [
  { key: 'registrations', label: 'Registrations' },
  { key: 'favourites', label: 'Favourites' },
  { key: 'certificates', label: 'Certificates' },
];

// S2-06 to S2-08: My events with three tabs.
export default function MyEventsScreen({ navigation }) {
  const theme = useTheme();
  const [section, setSection] = useState('registrations');
  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Content title="My events" />
      </Appbar.Header>
      <View style={styles.sections}>
        <SegmentTabs options={SECTIONS} value={section} onChange={setSection} testIDPrefix="my-events-tab" />
      </View>
      {section === 'registrations' ? <RegistrationsPanel navigation={navigation} /> : null}
      {section === 'favourites' ? <FavouritesPanel navigation={navigation} /> : null}
      {section === 'certificates' ? <CertificatesPanel /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { paddingHorizontal: 16 },
  certRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  certTitle: { fontFamily: fonts.bold },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  chip: { fontSize: 12, fontFamily: fonts.semibold, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden', alignSelf: 'flex-start' },
  cancel: { alignSelf: 'flex-end', marginTop: -6, marginBottom: 8 },
});

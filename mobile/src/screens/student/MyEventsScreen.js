import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Appbar, Button, Text, useTheme } from 'react-native-paper';

import { cancelRegistration, getMyRegistrations } from '../../api/registrations';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import EventCard from '../../components/EventCard';
import LoadingView from '../../components/LoadingView';
import SegmentTabs from '../../components/SegmentTabs';
import useLoad from '../../hooks/useLoad';
import { friendlyError } from '../../utils/eventState';

// S2-06: My events > Registrations (FR-REG-04). GET /my/registrations?when=upcoming|past.
// Each row shows a chip Registered or Cancelled. An upcoming registered event has
// "Cancel Selected Registration". Favourites and Certificates are added in later changes.
const WHEN = [
  { key: 'upcoming', label: 'Upcoming', empty: 'You have no upcoming registrations yet.' },
  { key: 'past', label: 'Past', empty: 'No past registrations to show.' },
];

function StatusChip({ status }) {
  const theme = useTheme();
  const active = status === 'ACTIVE';
  return (
    <Text
      style={[styles.chip, { backgroundColor: active ? '#DDF3E4' : '#E6E8EB', color: active ? '#14502B' : theme.colors.onSurface }]}
      testID="registration-chip"
    >
      {active ? 'Registered' : 'Cancelled'}
    </Text>
  );
}

export default function MyEventsScreen({ navigation }) {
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
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Content title="My events" />
      </Appbar.Header>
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  chip: { fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden', alignSelf: 'flex-start' },
  cancel: { alignSelf: 'flex-end', marginTop: -6, marginBottom: 8 },
});

import React, { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

import { getDeliveryFailures, retryDelivery } from '../../api/admin';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingView from '../../components/LoadingView';
import RoleGate from '../../components/RoleGate';
import ScreenHeader from '../../components/ScreenHeader';
import useLoad from '../../hooks/useLoad';
import { formatDateTime } from '../../utils/dates';
import { NOTIFICATION_LABELS, labelFor } from '../../utils/notificationTypes';
import { fonts } from '../../theme/theme';
import FilterChip from '../../components/FilterChip';

// S2-21: Delivery failures (NOT-09, ADM-07). GET /admin/delivery-failures?type=&status=.
// Email only (there is no Push chip). Filters for the status and the message type, and one row
// per email: type, recipient, status and attempts. A failed email that can be sent again has a
// Retry button (POST /admin/delivery-failures/:id/retry).
const STATUSES = [
  { key: 'FAILED', label: 'Failed' },
  { key: 'SENT', label: 'Sent' },
];

function Content({ navigation }) {
  const theme = useTheme();
  const [status, setStatus] = useState('FAILED');
  const [type, setType] = useState('');
  const { data, error, loading, refreshing, reload, refresh } = useLoad(() => getDeliveryFailures({ status, type }), [status, type]);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [problem, setProblem] = useState(null);

  async function retry(row) {
    setBusyId(row.id);
    setNotice(null);
    setProblem(null);
    try {
      const result = await retryDelivery(row.id);
      setNotice(result.ok ? `Sent again to ${row.to}.` : `It failed again for ${row.to}. Check the error below.`);
      refresh();
    } catch (e) {
      setProblem(e.message);
    } finally {
      setBusyId(null);
    }
  }

  const header = (
    <View>
      <View style={styles.chips}>
        {STATUSES.map((s) => (
          <FilterChip key={s.key} selected={status === s.key} onPress={() => setStatus(s.key)} style={styles.chip} testID={`status-${s.key}`}>
            {s.label}
          </FilterChip>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.types}>
        <FilterChip selected={type === ''} onPress={() => setType('')} style={styles.chip} testID="type-all">
          All types
        </FilterChip>
        {Object.keys(NOTIFICATION_LABELS).map((key) => (
          <FilterChip key={key} selected={type === key} onPress={() => setType(key)} style={styles.chip} testID={`type-${key}`}>
            {NOTIFICATION_LABELS[key]}
          </FilterChip>
        ))}
      </ScrollView>
      <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="failures-error" />
      <ErrorBanner message={problem} testID="retry-error" />
      <ErrorBanner tone="info" message={notice} testID="retry-notice" />
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Delivery failures" onBack={() => navigation.goBack()} />
      <FlatList
        data={loading ? [] : data || []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? <LoadingView message="Loading" /> : error ? null : <EmptyState icon="email-check-outline" message={status === 'FAILED' ? 'No failed emails. Everything was delivered.' : 'No sent emails match.'} testID="failures-empty" />
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { borderColor: theme.colors.outline }]} testID={`failure-${item.id}`}>
            <Text style={styles.type}>{labelFor(item.type)}</Text>
            <Text>{item.to}</Text>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>{item.subject}</Text>
            <Text style={styles.meta}>{`${item.status === 'FAILED' ? 'Failed' : 'Sent'} · ${item.attempts} attempt${item.attempts === 1 ? '' : 's'} · ${formatDateTime(item.createdAt)}`}</Text>
            {item.lastError ? <Text style={{ color: theme.colors.error }}>{item.lastError}</Text> : null}
            {item.status === 'FAILED' ? (
              <Button compact mode="outlined" onPress={() => retry(item)} loading={busyId === item.id} disabled={busyId !== null} style={styles.retry} testID={`retry-${item.id}`}>
                Retry
              </Button>
            ) : null}
          </View>
        )}
      />
    </View>
  );
}

export default function DeliveryFailuresScreen(props) {
  return (
    <RoleGate roles={['admin']}>
      <Content {...props} />
    </RoleGate>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  chips: { flexDirection: 'row', marginBottom: 4 },
  types: { marginBottom: 8 },
  chip: { marginRight: 8, marginBottom: 6 },
  row: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  type: { fontFamily: fonts.bold },
  meta: { fontSize: 12, marginTop: 2 },
  retry: { alignSelf: 'flex-start', marginTop: 8 },
});

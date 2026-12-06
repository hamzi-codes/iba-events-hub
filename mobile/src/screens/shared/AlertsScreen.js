import React, { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { Appbar, Button, Text, useTheme } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';

import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/alerts';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingView from '../../components/LoadingView';
import { useAlerts } from '../../context/AlertsContext';
import { useAuth } from '../../context/AuthContext';
import useLoad from '../../hooks/useLoad';
import { formatDateTime } from '../../utils/dates';
import { fonts, palette } from '../../theme/theme';

// S2-09: Alerts (FR-NOT-07), for every role. GET /notifications, POST /notifications/:id/read
// and /notifications/read-all. Newest first, bold with a dot when unread. Tapping a row
// marks it read and opens the event, or the submission for organisers and approvers.

// Where a tap goes. Decisions go to the organiser's submission, the approver alert to the
// review screen, everything else to the event itself.
function openAlert(navigation, user, n) {
  if (!n.eventId) return;
  const roles = user?.roles || [];
  if (n.type && n.type.startsWith('DECISION_') && roles.includes('organiser')) {
    navigation.getParent()?.navigate('Submissions', { screen: 'SubmissionDetail', params: { eventId: n.eventId } });
  } else if (n.type === 'APPROVER_ALERT' && roles.includes('approver')) {
    navigation.getParent()?.navigate('Queue', { screen: 'ReviewSubmission', params: { eventId: n.eventId } });
  } else {
    navigation.navigate('EventDetails', { eventId: n.eventId });
  }
}

export default function AlertsScreen({ navigation }) {
  const theme = useTheme();
  const { user } = useAuth();
  const { setUnread, refreshUnread } = useAlerts();
  const { data, error, loading, refreshing, reload, refresh } = useLoad(() => getNotifications(), []);

  // Opening the tab loads the list again and refreshes the badge.
  useFocusEffect(
    useCallback(() => {
      refreshUnread();
    }, [refreshUnread])
  );

  async function handleOpen(n) {
    if (!n.readAt) {
      try {
        await markNotificationRead(n.id);
        refresh();
        refreshUnread();
      } catch {
        // Marking it read failed, but the person can still open the event.
      }
    }
    openAlert(navigation, user, n);
  }

  async function handleMarkAll() {
    try {
      await markAllNotificationsRead();
      setUnread(0);
      refresh();
    } catch {
      refresh();
    }
  }

  const unread = data ? data.unreadCount : 0;

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Content title="Alerts" />
      </Appbar.Header>
      <FlatList
        data={loading ? [] : data?.items || []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={
          <View>
            <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="alerts-error" />
            {unread > 0 ? (
              <Button compact onPress={handleMarkAll} style={styles.markAll} testID="mark-all-read">
                Mark all read
              </Button>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <LoadingView message="Loading alerts" />
          ) : error ? null : (
            <EmptyState icon="bell-outline" message="No alerts yet. We will tell you about new events, registrations and decisions here." testID="alerts-empty" />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => handleOpen(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.readAt ? '' : 'Unread. '}${item.title}`}
            style={({ pressed }) => [
              styles.row,
              { borderColor: item.readAt ? palette.outlineSoft : palette.primary, backgroundColor: item.readAt ? theme.colors.surface : palette.primarySoft, opacity: pressed ? 0.85 : 1 },
            ]}
            testID={`alert-${item.id}`}
          >
            <View style={[styles.dot, { backgroundColor: item.readAt ? 'transparent' : theme.colors.primary }]} />
            <View style={styles.text}>
              <Text style={[styles.title, !item.readAt && styles.unread]}>{item.title}</Text>
              {item.body ? <Text style={{ color: theme.colors.onSurfaceVariant }}>{item.body}</Text> : null}
              <Text style={styles.time}>{formatDateTime(item.createdAt)}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  markAll: { alignSelf: 'flex-end', marginBottom: 4 },
  row: { flexDirection: 'row', borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 5, marginRight: 10 },
  text: { flex: 1 },
  title: { fontSize: 15, marginBottom: 2 },
  unread: { fontFamily: fonts.semibold, color: palette.primaryDark },
  time: { fontSize: 12, marginTop: 4, color: palette.textMuted },
});

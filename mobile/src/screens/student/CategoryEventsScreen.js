import React from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';

import { searchEvents } from '../../api/discover';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import EventCard from '../../components/EventCard';
import LoadingView from '../../components/LoadingView';
import ScreenHeader from '../../components/ScreenHeader';
import useLoad from '../../hooks/useLoad';
import { todayString } from '../../utils/dates';

// S2-26: Category events (FR-CAT-04). GET /events/search?eventCategory=key&from=today.
// The title is the category name. Upcoming events from all organisations, soonest first.
// Opened from Home, from a chip on any event, or from Search.
export default function CategoryEventsScreen({ navigation, route }) {
  const theme = useTheme();
  const { key, name } = route.params;
  const { data, error, loading, refreshing, reload, refresh } = useLoad(
    () => searchEvents({ eventCategory: [key], from: todayString() }),
    [key]
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title={name} onBack={() => navigation.goBack()} />
      <FlatList
        data={loading ? [] : data?.items || []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={<ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="category-events-error" />}
        ListEmptyComponent={
          loading ? <LoadingView message="Loading events" /> : error ? null : <EmptyState message="No upcoming events in this category yet." testID="category-events-empty" />
        }
        renderItem={({ item }) => (
          <EventCard event={item} onPress={() => navigation.navigate('EventDetails', { eventId: item.id })} testID={`event-card-${item.id}`} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
});

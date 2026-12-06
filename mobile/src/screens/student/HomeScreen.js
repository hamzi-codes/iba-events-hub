import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Badge, Text, useTheme } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { getCategories } from '../../api/browse';
import { getEventCategories } from '../../api/discover';
import CalendarView from '../../components/CalendarView';
import SegmentTabs from '../../components/SegmentTabs';
import { useAlerts } from '../../context/AlertsContext';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingView from '../../components/LoadingView';
import LogoTile from '../../components/LogoTile';
import useLoad from '../../hooks/useLoad';
import { coverColors, coverKind } from '../../components/CoverArt';
import { fonts, palette } from '../../theme/theme';

// Screen 5: Home (BRW-01, BRW-06). GET /categories.
// Three cards: Societies, Schools, Departments, each with the number of organisations.
// Sprint 2 adds a search bar, a bell with the unread count, a Browse / Calendar switch (D22)
// and a "Browse by category" row of event categories (S2-01).
const countText = (n) => `${n} ${n === 1 ? 'organisation' : 'organisations'}`;

export default function HomeScreen({ navigation }) {
  const theme = useTheme();
  const { data, error, loading, refreshing, reload, refresh } = useLoad(() => getCategories(), []);
  const eventCategories = useLoad(() => getEventCategories(), []);
  const { unread, refreshUnread } = useAlerts();
  const [mode, setMode] = useState('browse'); // browse | calendar

  // The bell count refreshes each time Home is shown.
  useFocusEffect(
    useCallback(() => {
      refreshUnread();
    }, [refreshUnread])
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Content title="IBA Events" titleStyle={{ fontFamily: fonts.heading, fontSize: 22, color: palette.primaryDark }} />
        <View>
          <Appbar.Action
            icon="bell-outline"
            onPress={() => navigation.getParent()?.navigate('Alerts')}
            accessibilityLabel={unread > 0 ? `Alerts, ${unread} unread` : 'Alerts'}
            testID="home-bell"
          />
          {unread > 0 ? <Badge style={styles.badge} size={16}>{unread}</Badge> : null}
        </View>
      </Appbar.Header>
      <Pressable
        onPress={() => navigation.navigate('Search')}
        accessibilityRole="search"
        accessibilityLabel="Search events"
        style={[styles.searchBar, { borderColor: palette.outlineSoft, backgroundColor: theme.colors.surface }]}
        testID="home-search"
      >
        <MaterialCommunityIcons name="magnify" size={22} color={palette.primary} />
        <Text style={{ marginLeft: 8, color: theme.colors.onSurfaceVariant }}>Search events</Text>
      </Pressable>
      <View style={styles.switch}>
        <SegmentTabs options={[{ key: 'browse', label: 'Browse' }, { key: 'calendar', label: 'Calendar' }]} value={mode} onChange={setMode} testIDPrefix="home-mode" />
      </View>
      {mode === 'calendar' ? (
        <ScrollView contentContainerStyle={styles.content}>
          <CalendarView onOpenEvent={(e) => navigation.navigate('EventDetails', { eventId: e.id })} />
        </ScrollView>
      ) : loading ? (
        <LoadingView message="Loading" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        >
          <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="home-error" />
          {data && data.length === 0 ? (
            <EmptyState message="There is nothing to browse yet. Please check back soon." testID="home-empty" />
          ) : null}
          {(eventCategories.data || []).length > 0 ? (
            <View>
              <Text style={styles.browseBy}>Browse by category:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryRow} testID="home-categories">
                {eventCategories.data.map((c) => (
                  <Pressable
                    key={c.key}
                    onPress={() => navigation.navigate('CategoryEvents', { key: c.key, name: c.name })}
                    accessibilityRole="button"
                    accessibilityLabel={`${c.name}, ${c.upcomingCount} upcoming`}
                    style={[styles.categoryChip, { borderColor: palette.outlineSoft, backgroundColor: theme.colors.surface }]}
                    testID={`home-category-${c.key}`}
                  >
                    <View style={[styles.categoryDot, { backgroundColor: coverColors(coverKind([c]))[1] }]} />
                    <Text style={styles.categoryName}>{c.name}</Text>
                    <Text style={styles.categoryCount}>{`${c.upcomingCount} upcoming`}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}
          {data && data.length > 0 ? <Text style={styles.browseBy}>Browse by organisation:</Text> : null}
          {(data || []).map((category) => (
            <Pressable
              key={category.key}
              onPress={() => navigation.navigate('OrganisationList', { category: category.key, label: category.label })}
              accessibilityRole="button"
              accessibilityLabel={`${category.label}, ${countText(category.organisationCount)}`}
              style={({ pressed }) => [
                styles.card,
                { borderColor: palette.outlineSoft, backgroundColor: theme.colors.surface, opacity: pressed ? 0.85 : 1 },
              ]}
              testID={`home-card-${category.key}`}
            >
              <LogoTile size={56} />
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{category.label}</Text>
                <Text style={styles.cardSub}>{countText(category.organisationCount)}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-down" size={24} color={palette.primary} />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  browseBy: { fontSize: 16, fontFamily: fonts.heading, color: palette.primaryDark, marginBottom: 10 },
  badge: { position: 'absolute', top: 4, right: 4 },
  searchBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 8, padding: 12, borderWidth: 1, borderRadius: 999 },
  switch: { paddingHorizontal: 16 },
  categoryRow: { marginBottom: 14 },
  categoryChip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, marginRight: 8 },
  categoryDot: { width: 18, height: 6, borderRadius: 3, marginBottom: 6 },
  categoryName: { fontFamily: fonts.semibold, color: palette.primaryDark },
  categoryCount: { fontSize: 12, color: palette.textMuted },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    elevation: 1,
    shadowColor: palette.primaryDark,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  cardText: { flex: 1, marginLeft: 14 },
  cardTitle: { fontSize: 18, fontFamily: fonts.heading, color: palette.primaryDark },
  cardSub: { marginTop: 2, color: palette.textMuted },
});

import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';

import { getEventRegistrations } from '../../api/registrations';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingView from '../../components/LoadingView';
import ScreenHeader from '../../components/ScreenHeader';
import useLoad from '../../hooks/useLoad';
import { fonts, palette } from '../../theme/theme';

// S2-14: Registrations list (FR-REG-05). GET /events/:id/registrations?search=
// A bar "x of capacity seats taken", a search box for names, then name and email rows.
// Only the organiser of the event (and admin) can open it; the server answers 403 otherwise.
export default function RegistrationsListScreen({ navigation, route }) {
  const theme = useTheme();
  const { eventId, title } = route.params;
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');

  // Wait a moment after typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, error, loading, refreshing, reload, refresh } = useLoad(() => getEventRegistrations(eventId, { search }), [eventId, search]);

  const bar = data ? `${data.total} of ${data.capacity != null ? data.capacity : 'unlimited'} seats taken` : '';

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Registrations" onBack={() => navigation.goBack()} />
      <FlatList
        data={loading ? [] : data?.items || []}
        keyExtractor={(item) => item.userId}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={
          <View>
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {data ? (
              <Text style={[styles.bar, { backgroundColor: theme.colors.secondaryContainer }]} testID="registrations-bar">
                {bar}
              </Text>
            ) : null}
            <TextInput
              mode="outlined"
              label="Search by name"
              value={text}
              onChangeText={setText}
              style={styles.search}
              autoCapitalize="none"
              testID="registrations-search"
            />
            <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="registrations-error" />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <LoadingView message="Loading registrations" />
          ) : error ? null : (
            <EmptyState icon="account-multiple-outline" message={search ? 'No one with that name.' : 'No one has registered yet.'} testID="registrations-empty" />
          )
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { borderColor: theme.colors.outline }]} testID={`registration-row-${item.userId}`}>
            <Text style={styles.name}>{item.fullName}</Text>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>{item.email}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  title: { fontFamily: fonts.bold, fontSize: 16, marginBottom: 8 },
  bar: { padding: 10, borderRadius: 12, marginBottom: 10, fontFamily: fonts.semibold },
  search: { marginBottom: 12 },
  row: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 8 },
  name: { fontFamily: fonts.bold },
});

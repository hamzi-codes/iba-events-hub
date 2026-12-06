import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Appbar, Button, Text, TextInput, useTheme } from 'react-native-paper';

import { getEventCategories, searchEvents } from '../../api/discover';
import DateTimeField from '../../components/DateTimeField';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import EventCard from '../../components/EventCard';
import FilterChip from '../../components/FilterChip';
import SwitchRow from '../../components/SwitchRow';
import useLoad from '../../hooks/useLoad';
import { fonts, palette } from '../../theme/theme';

// S2-03: Search and filter (FR-BRW-10, CAT-04). GET /events/search.
// A search box (at least 2 characters, or empty when a category is chosen), "Organised by"
// chips (society, school, department), "Category" chips (several allowed, any match),
// start and end date, Registration required, Apply and Clear. Two different kinds of chips,
// labelled differently on purpose (Sprint 2 doc 8.1, D34).
const ORGANISED_BY = [
  { key: 'all', label: 'All' },
  { key: 'society', label: 'Societies' },
  { key: 'school', label: 'Schools' },
  { key: 'department', label: 'Departments' },
];

const EMPTY_FILTERS = { q: '', category: 'all', keys: [], from: '', to: '', registrationRequired: false };

export default function SearchScreen({ navigation, route }) {
  const theme = useTheme();
  const categories = useLoad(() => getEventCategories(), []);
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, keys: route?.params?.eventCategory ? [route.params.eventCategory] : [] });
  const [results, setResults] = useState(null); // null = nothing searched yet
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const toggleKey = (key) => set({ keys: filters.keys.includes(key) ? filters.keys.filter((k) => k !== key) : [...filters.keys, key] });

  async function apply() {
    setBusy(true);
    setError(null);
    try {
      const text = filters.q.trim();
      const result = await searchEvents({
        q: text,
        category: filters.category,
        eventCategory: filters.keys,
        from: filters.from || undefined,
        to: filters.to || undefined,
        registrationRequired: filters.registrationRequired ? true : undefined,
      });
      setResults(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setFilters(EMPTY_FILTERS);
    setResults(null);
    setError(null);
  }

  const header = (
    <View>
      <TextInput
        mode="outlined"
        label="Search events"
        value={filters.q}
        onChangeText={(q) => set({ q })}
        onSubmitEditing={apply}
        returnKeyType="search"
        left={<TextInput.Icon icon="magnify" />}
        outlineColor={palette.outline}
        activeOutlineColor={palette.primary}
        outlineStyle={{ borderRadius: 999 }}
        style={styles.input}
        testID="search-input"
      />
      <Text style={styles.label}>Organised by</Text>
      <View style={styles.chips}>
        {ORGANISED_BY.map((o) => (
          <FilterChip key={o.key} selected={filters.category === o.key} onPress={() => set({ category: o.key })} testID={`organised-${o.key}`}>
            {o.label}
          </FilterChip>
        ))}
      </View>
      {(categories.data || []).length > 0 ? (
        <View>
          <Text style={styles.label}>Category</Text>
          <View style={styles.chips}>
            {categories.data.map((c) => (
              <FilterChip key={c.key} selected={filters.keys.includes(c.key)} onPress={() => toggleKey(c.key)} testID={`search-category-${c.key}`}>
                {c.name}
              </FilterChip>
            ))}
          </View>
        </View>
      ) : null}
      <DateTimeField label="From" mode="date" value={filters.from} onChange={(from) => set({ from })} allowPast placeholder="Start date" testID="search-from" />
      <DateTimeField label="To" mode="date" value={filters.to} onChange={(to) => set({ to })} allowPast placeholder="End date" testID="search-to" />
      <SwitchRow label="Registration required" value={filters.registrationRequired} onValueChange={(registrationRequired) => set({ registrationRequired })} testID="search-registration" />
      <View style={styles.buttons}>
        <Button onPress={clear} testID="search-clear">
          Clear
        </Button>
        <Button mode="contained" buttonColor={palette.primary} onPress={apply} loading={busy} disabled={busy} testID="search-apply">
          Apply
        </Button>
      </View>
      <ErrorBanner message={error} testID="search-error" />
      {results ? <Text style={styles.count} testID="search-count">{`${results.total} result${results.total === 1 ? '' : 's'}`}</Text> : null}
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Content title="Search" />
      </Appbar.Header>
      <FlatList
        data={results?.items || []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={categories.refreshing} onRefresh={categories.refresh} />}
        ListHeaderComponent={header}
        ListEmptyComponent={results ? <EmptyState icon="magnify" message="No events match. Try fewer filters." testID="search-empty" /> : null}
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
  input: { marginBottom: 8 },
  label: { fontFamily: fonts.semibold, color: palette.primaryDark, marginTop: 8, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
    buttons: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 8 },
  count: { fontFamily: fonts.heading, color: palette.primaryDark, marginVertical: 8 },
});

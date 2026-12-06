import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Chip, IconButton, Text, useTheme } from 'react-native-paper';

import { getCalendar, getEventCategories } from '../api/discover';
import useLoad from '../hooks/useLoad';
import {
  addMonths,
  currentMonthKey,
  dayKey,
  daysInMonth,
  firstWeekday,
  formatTime,
  monthTitle,
} from '../utils/dates';
import CategoryChips from './CategoryChips';
import EmptyState from './EmptyState';
import ErrorBanner from './ErrorBanner';
import LoadingView from './LoadingView';
import { fonts } from '../theme/theme';

// S2-02: Calendar view (FR-CAL-01, CAT-04). GET /calendar?month=YYYY-MM&category=&eventCategory=
// A month grid with a mark on days that have events, previous and next month, "Organised by"
// chips, a Category dropdown, tap a day to list its events, tap an event to open it.
const ORGANISED_BY = [
  { key: 'all', label: 'All' },
  { key: 'society', label: 'Societies' },
  { key: 'school', label: 'Schools' },
  { key: 'department', label: 'Departments' },
];
const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CalendarView({ onOpenEvent }) {
  const theme = useTheme();
  const [month, setMonth] = useState(currentMonthKey());
  const [category, setCategory] = useState('all');
  const [eventCategory, setEventCategory] = useState(null); // null = all categories
  const [selectedDay, setSelectedDay] = useState(null);

  const categories = useLoad(() => getEventCategories(), []);
  const { data, error, loading, reload } = useLoad(() => getCalendar({ month, category, eventCategory }), [month, category, eventCategory]);

  const byDay = useMemo(() => {
    const map = {};
    (data || []).forEach((e) => {
      const key = dayKey(e.startAt);
      (map[key] = map[key] || []).push(e);
    });
    return map;
  }, [data]);

  const cells = [];
  for (let i = 0; i < firstWeekday(month); i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth(month); d += 1) cells.push(d);

  const keyFor = (d) => `${month}-${String(d).padStart(2, '0')}`;
  const dayEvents = selectedDay ? byDay[selectedDay] || [] : [];

  function changeMonth(n) {
    setMonth(addMonths(month, n));
    setSelectedDay(null);
  }

  return (
    <View>
      <View style={styles.monthRow}>
        <IconButton icon="chevron-left" onPress={() => changeMonth(-1)} accessibilityLabel="Previous month" testID="calendar-prev" />
        <Text style={styles.month} testID="calendar-month">{monthTitle(month)}</Text>
        <IconButton icon="chevron-right" onPress={() => changeMonth(1)} accessibilityLabel="Next month" testID="calendar-next" />
      </View>

      <Text style={styles.label}>Organised by</Text>
      <View style={styles.chips}>
        {ORGANISED_BY.map((o) => (
          <Chip key={o.key} selected={category === o.key} showSelectedOverlay onPress={() => setCategory(o.key)} style={styles.chip} testID={`calendar-organised-${o.key}`}>
            {o.label}
          </Chip>
        ))}
      </View>

      {(categories.data || []).length > 0 ? (
        <View>
          <Text style={styles.label}>Category</Text>
          <View style={styles.chips}>
            <Chip selected={eventCategory === null} showSelectedOverlay onPress={() => setEventCategory(null)} style={styles.chip} testID="calendar-category-all">
              All categories
            </Chip>
            {categories.data.map((c) => (
              <Chip key={c.key} selected={eventCategory === c.key} showSelectedOverlay onPress={() => setEventCategory(c.key)} style={styles.chip} testID={`calendar-category-${c.key}`}>
                {c.name}
              </Chip>
            ))}
          </View>
        </View>
      ) : null}

      <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="calendar-error" />

      <View style={styles.grid} testID="calendar-grid">
        {WEEK.map((w, i) => (
          <Text key={`h${i}`} style={styles.weekday}>{w}</Text>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <View key={`b${i}`} style={styles.cell} />;
          const key = keyFor(d);
          const has = Boolean(byDay[key]);
          const selected = selectedDay === key;
          return (
            <Pressable
              key={key}
              onPress={() => setSelectedDay(selected ? null : key)}
              accessibilityRole="button"
              accessibilityLabel={`${d} ${monthTitle(month)}${has ? `, ${byDay[key].length} events` : ''}`}
              style={[styles.cell, selected && { backgroundColor: theme.colors.secondaryContainer, borderRadius: 6 }]}
              testID={`calendar-day-${d}`}
            >
              <Text>{d}</Text>
              <View style={[styles.mark, { backgroundColor: has ? theme.colors.primary : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <LoadingView message="Loading calendar" />
      ) : !error && (data || []).length === 0 ? (
        <EmptyState message="No events this month." testID="calendar-empty" />
      ) : null}

      {selectedDay ? (
        <View style={styles.dayList}>
          {dayEvents.length === 0 ? <Text style={styles.noDay}>No events on this day.</Text> : null}
          {dayEvents.map((e) => (
            <Pressable
              key={e.id}
              onPress={() => onOpenEvent(e)}
              accessibilityRole="button"
              style={[styles.event, { borderColor: theme.colors.outline, backgroundColor: theme.colors.surface }]}
              testID={`calendar-event-${e.id}`}
            >
              <Text style={styles.eventTitle}>{e.title}</Text>
              <Text>{`${formatTime(e.startAt)} - ${formatTime(e.endAt)} · ${e.organisationName}`}</Text>
              <CategoryChips categories={e.eventCategories} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontSize: 18, fontFamily: fonts.bold },
  label: { fontFamily: fonts.bold, marginTop: 6, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { marginRight: 6, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.bold, paddingBottom: 4 },
  cell: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 6, height: 6, borderRadius: 3, marginTop: 3 },
  dayList: { marginTop: 12 },
  noDay: { marginBottom: 8 },
  event: { borderWidth: 1, borderRadius: 4, padding: 12, marginBottom: 8 },
  eventTitle: { fontFamily: fonts.bold, fontSize: 15 },
});

import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';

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
  nowInPakistan,
} from '../utils/dates';
import CategoryChips from './CategoryChips';
import EmptyState from './EmptyState';
import FilterChip from './FilterChip';
import ErrorBanner from './ErrorBanner';
import LoadingView from './LoadingView';
import { fonts, palette } from '../theme/theme';
import { coverColors, coverKind } from './CoverArt';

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

  const todayKey = nowInPakistan().format('YYYY-MM-DD');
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
          <FilterChip key={o.key} selected={category === o.key} onPress={() => setCategory(o.key)} testID={`calendar-organised-${o.key}`}>
            {o.label}
          </FilterChip>
        ))}
      </View>

      {(categories.data || []).length > 0 ? (
        <View>
          <Text style={styles.label}>Category</Text>
          <View style={styles.chips}>
            <FilterChip selected={eventCategory === null} onPress={() => setEventCategory(null)} testID="calendar-category-all">
              All categories
            </FilterChip>
            {categories.data.map((c) => (
              <FilterChip key={c.key} selected={eventCategory === c.key} onPress={() => setEventCategory(c.key)} testID={`calendar-category-${c.key}`}>
                {c.name}
              </FilterChip>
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
          const today = key === todayKey;
          return (
            <Pressable
              key={key}
              onPress={() => setSelectedDay(selected ? null : key)}
              accessibilityRole="button"
              accessibilityLabel={`${d} ${monthTitle(month)}${has ? `, ${byDay[key].length} events` : ''}`}
              style={styles.cell}
              testID={`calendar-day-${d}`}
            >
              <View style={[styles.day, today && styles.dayToday, selected && styles.daySelected]}>
                <Text style={[styles.dayText, selected && styles.dayTextOn]}>{d}</Text>
              </View>
              <View style={[styles.mark, { backgroundColor: has ? palette.accent : 'transparent' }]} />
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
              style={[styles.event, { borderColor: palette.outlineSoft, backgroundColor: theme.colors.surface }]}
              testID={`calendar-event-${e.id}`}
            >
              <View style={[styles.eventStripe, { backgroundColor: coverColors(coverKind(e.eventCategories))[1] }]} />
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
  month: { fontSize: 18, fontFamily: fonts.heading, color: palette.primaryDark },
  label: { fontFamily: fonts.semibold, color: palette.primaryDark, marginTop: 6, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, backgroundColor: palette.surface, borderRadius: 18, padding: 8, borderWidth: 1, borderColor: palette.outlineSoft },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.semibold, color: palette.textMuted, paddingBottom: 4 },
  cell: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
  day: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayToday: { borderWidth: 1.5, borderColor: palette.primary },
  daySelected: { backgroundColor: palette.primary, borderColor: palette.primary },
  dayText: { fontFamily: fonts.medium, color: palette.text },
  dayTextOn: { color: palette.onPrimary },
  mark: { width: 6, height: 6, borderRadius: 3, marginTop: 1 },
  dayList: { marginTop: 12 },
  noDay: { marginBottom: 8 },
  event: { borderWidth: 1, borderRadius: 16, paddingVertical: 12, paddingRight: 12, paddingLeft: 18, marginBottom: 8, overflow: 'hidden' },
  eventStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  eventTitle: { fontFamily: fonts.heading, fontSize: 15, color: palette.primaryDark },
});

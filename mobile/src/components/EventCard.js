import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { formatDateTime } from '../utils/dates';
import { seatsTag } from '../utils/eventState';
import CategoryChips from './CategoryChips';
import SeatsBar from './SeatsBar';
import StatusPill from './StatusPill';
import { fonts, palette } from '../theme/theme';
import { coverColors, coverKind } from './CoverArt';

// One event row as drawn on the Organisation page: date and time with venue on the left,
// the event name next to it, and a label on the right. The label shows the status for
// anything that is not Approved, so a cancelled event is clearly marked (FR-BRW-06).
// Sprint 2: approved upcoming events also show "N slots left", "Full" or "No sign-up required".
export default function EventCard({ event, onPress, right, testID }) {
  const theme = useTheme();
  const place = event.isOnline ? 'Online' : event.venue?.name || '';
  const seats = seatsTag(event);
  const tag =
    right !== undefined ? (
      right
    ) : event.status !== 'APPROVED' ? (
      <StatusPill status={event.status} />
    ) : seats ? (
      <View>
        <Text style={[styles.seats, seats === 'Full' && { color: theme.colors.error }]} testID="event-seats-tag">
          {seats}
        </Text>
        <SeatsBar event={event} testID="event-seats-bar" />
      </View>
    ) : null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${formatDateTime(event.startAt)}, ${place}`}
      style={({ pressed }) => [
        styles.card,
        { borderColor: palette.outlineSoft, backgroundColor: theme.colors.surface, opacity: pressed ? 0.85 : 1 },
      ]}
      testID={testID}
    >
      <View style={[styles.stripe, { backgroundColor: coverColors(coverKind(event.eventCategories))[1] }]} />
      <View style={styles.left}>
        <Text style={styles.small}>{formatDateTime(event.startAt)}</Text>
        <Text style={[styles.small, styles.place]}>{place}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={styles.title}>{event.title}</Text>
        <CategoryChips categories={event.eventCategories} />
      </View>
      {tag ? <View style={styles.right}>{tag}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingRight: 12,
    paddingLeft: 16,
    marginBottom: 10,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: palette.primaryDark,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  place: { color: palette.textMuted, fontFamily: fonts.regular },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  left: { flex: 1.1 },
  middle: { flex: 1.3, paddingHorizontal: 8 },
  right: { marginLeft: 4, width: 90 },
  small: { fontSize: 12, fontFamily: fonts.medium, color: palette.primary },
  seats: { fontSize: 12, textAlign: 'right', marginBottom: 4, fontFamily: fonts.semibold, color: palette.success },
  title: { fontSize: 15, fontFamily: fonts.heading, color: palette.primaryDark },
});

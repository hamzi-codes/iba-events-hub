import React from 'react';
import { StyleSheet, View } from 'react-native';

import { palette } from '../theme/theme';

// Thin bar showing how full an event is (registered out of capacity). Shown only when the event
// needs registration and has a capacity. Amber while there is room, red when full. The words
// ("N slots left", "Full") are always shown next to it, so the bar is never the only clue.
export default function SeatsBar({ event, width, testID }) {
  if (!event.registrationRequired || !event.capacity) return null;
  const taken = Math.min(event.capacity, event.registeredCount || 0);
  const ratio = taken / event.capacity;
  const full = event.seatsLeft === 0;
  return (
    <View style={[styles.track, width ? { width } : null]} testID={testID} accessibilityElementsHidden importantForAccessibility="no">
      <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%`, backgroundColor: full ? palette.error : palette.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, backgroundColor: palette.outlineSoft, overflow: 'hidden', alignSelf: 'stretch' },
  fill: { height: 6, borderRadius: 3 },
});

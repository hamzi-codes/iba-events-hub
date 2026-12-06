import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { fonts } from '../theme/theme';

// Small label for an event status. The word is always shown, so colour is never the only clue.
const STYLES = {
  DRAFT: { label: 'Draft', bg: '#E8EFFC', fg: '#0E2A63' },
  PENDING: { label: 'Pending', bg: '#FFF3DC', fg: '#9A5B00' },
  CHANGES_REQUESTED: { label: 'Changes requested', bg: '#FFE8D6', fg: '#8A3B00' },
  APPROVED: { label: 'Approved', bg: '#E1F5F1', fg: '#0B6558' },
  REJECTED: { label: 'Rejected', bg: '#FCE8E6', fg: '#5C1410' },
  CANCELLED: { label: 'Cancelled', bg: '#EAEEF5', fg: '#3A4660' },
};

export default function StatusPill({ status, testID }) {
  const style = STYLES[status];
  if (!style) return null;
  return (
    <View style={[styles.pill, { backgroundColor: style.bg }]} testID={testID}>
      <Text style={[styles.text, { color: style.fg }]}>{style.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontFamily: fonts.semibold },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { fonts, palette } from '../theme/theme';

// "Label   value" line used on the detail and review screens.
export default function InfoRow({ label, value, testID }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={styles.row} testID={testID}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingVertical: 4 },
  label: { width: 104, color: palette.textMuted, fontFamily: fonts.medium },
  value: { flex: 1 },
});

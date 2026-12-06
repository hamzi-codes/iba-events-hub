import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { palette } from '../theme/theme';

// Friendly message for an empty list, never a blank screen (FR-BRW-08).
export default function EmptyState({ message, icon = 'calendar-blank-outline', testID }) {
  return (
    <View style={styles.box} testID={testID}>
      <View style={styles.badge}>
        <MaterialCommunityIcons name={icon} size={34} color={palette.primary} />
      </View>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 },
  badge: { width: 76, height: 76, borderRadius: 38, backgroundColor: palette.primarySoft, alignItems: 'center', justifyContent: 'center' },
  text: { marginTop: 14, textAlign: 'center', color: palette.textMuted },
});

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { fonts, palette } from '../theme/theme';

// Underlined tabs as on the Organisation page (Upcoming, Past). options: [{ key, label }].
export default function SegmentTabs({ options, value, onChange, testIDPrefix = 'tab' }) {
  const theme = useTheme();
  return (
    <View style={[styles.tabs, { borderBottomColor: palette.outlineSoft }]}>
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.tab, selected && { borderBottomColor: theme.colors.primary }]}
            testID={`${testIDPrefix}-${o.key}`}
          >
            <Text style={[styles.text, { color: palette.textMuted }, selected && { fontFamily: fonts.semibold, color: theme.colors.primary }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1, marginBottom: 14 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  text: { fontSize: 15, fontFamily: fonts.medium },
});

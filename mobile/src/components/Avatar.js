import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { fonts, palette } from '../theme/theme';

// Round avatar with the person's initials (there are no profile pictures in the app).
export default function Avatar({ name, size = 44 }) {
  const initials = (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]} accessibilityElementsHidden importantForAccessibility="no">
      <Text style={{ fontFamily: fonts.heading, fontSize: size * 0.38, color: palette.onAccent }}>{initials || '?'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
});

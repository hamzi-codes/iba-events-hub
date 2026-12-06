import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { fonts, palette } from '../theme/theme';

// Small rounded tile used in lists. Shows the first letters of `name` when given, otherwise a
// calendar icon. Soft blue tile with navy lettering (organisation logos are not available yet, BR-05).
export default function LogoTile({ size = 48, name }) {
  const initials = (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  return (
    <View
      style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3 }]}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      {initials ? (
        <Text style={{ fontFamily: fonts.heading, fontSize: size * 0.34, color: palette.primaryDark }}>{initials}</Text>
      ) : (
        <MaterialCommunityIcons name="calendar-star" size={size * 0.5} color={palette.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: palette.primarySoft, alignItems: 'center', justifyContent: 'center' },
});

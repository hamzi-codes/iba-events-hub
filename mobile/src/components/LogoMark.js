import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Text } from 'react-native-paper';

import { fonts, palette } from '../theme/theme';

// The app's own mark: a calendar with an amber "today" dot. This is our own made-up logo,
// not the official IBA logo (BR-05 is not supplied yet).
export function LogoMark({ size = 48, onDark = false }) {
  const from = onDark ? '#FFFFFF' : '#2F6BE0';
  const to = onDark ? '#DCE6FB' : palette.primaryDark;
  const line = onDark ? palette.primaryDark : '#FFFFFF';
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityElementsHidden importantForAccessibility="no">
      <Defs>
        <LinearGradient id="markGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="64" height="64" rx="18" fill="url(#markGrad)" />
      <Rect x="14" y="19" width="36" height="31" rx="7" fill="none" stroke={line} strokeWidth="3.4" />
      <Path d="M24 14v10M40 14v10M14 29h36" stroke={line} strokeWidth="3.4" strokeLinecap="round" />
      <Circle cx="24" cy="40" r="2.6" fill={line} />
      <Circle cx="32" cy="40" r="2.6" fill={line} />
      <Circle cx="41" cy="40" r="5" fill={palette.accent} />
    </Svg>
  );
}

// Mark plus the "IBA Events Hub" wordmark.
export default function LogoLockup({ size = 64, onDark = false, stacked = false }) {
  const name = onDark ? '#FFFFFF' : palette.primaryDark;
  const sub = onDark ? '#BFD2FA' : palette.primary;
  return (
    <View
      style={[styles.row, stacked && styles.stacked]}
      accessible
      accessibilityLabel="IBA Events Hub logo"
    >
      <LogoMark size={size} onDark={onDark} />
      <View style={stacked ? styles.textStacked : styles.text}>
        <Text style={{ fontFamily: fonts.headingBold, fontSize: size * 0.5, lineHeight: size * 0.58, letterSpacing: 1, color: name }}>
          IBA
        </Text>
        <Text style={{ fontFamily: fonts.medium, fontSize: size * 0.27, lineHeight: size * 0.36, color: sub }}>
          Events Hub
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  stacked: { flexDirection: 'column' },
  text: { marginLeft: 14 },
  textStacked: { marginTop: 12, alignItems: 'center' },
});

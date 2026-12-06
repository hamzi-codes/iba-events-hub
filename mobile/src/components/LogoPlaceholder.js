import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { palette } from '../theme/theme';
import { LogoMark } from './LogoMark';

// Picture slots from the wireframes, drawn with our own artwork (BR-05 official IBA logo
// still not supplied, logged in docs/deviations.md).
//   default: the app mark (Login, under the app name)
//   label="Envelope": the envelope picture on Verify email
//   label="Banner": the banner on the organisation page
export default function LogoPlaceholder({ label = 'LOGO', height = 120 }) {
  if (label === 'Envelope') {
    return (
      <View style={[styles.box, { height }]} accessibilityLabel="Envelope picture">
        <Svg width={height * 0.9} height={height * 0.7} viewBox="0 0 90 70">
          <Rect x="6" y="14" width="78" height="50" rx="9" fill="#FFFFFF" stroke={palette.primary} strokeWidth="3" />
          <Path d="M10 20l35 25 35-25" fill="none" stroke={palette.primary} strokeWidth="3" strokeLinejoin="round" />
          <Circle cx="72" cy="16" r="10" fill={palette.accent} />
          <Path d="M67 16l4 4 7-8" fill="none" stroke={palette.primaryDark} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    );
  }
  if (label === 'Banner') {
    return (
      <View style={[styles.box, styles.banner, { height }]} accessibilityLabel="Organisation banner">
        <Svg width="100%" height="100%" viewBox="0 0 360 90" preserveAspectRatio="xMidYMid slice">
          <Rect width="360" height="90" fill={palette.primary} />
          <Circle cx="50" cy="30" r="70" fill="#FFFFFF" fillOpacity="0.12" />
          <Circle cx="280" cy="20" r="46" fill={palette.accent} fillOpacity="0.9" />
          <Circle cx="330" cy="85" r="60" fill={palette.primaryDark} fillOpacity="0.5" />
        </Svg>
      </View>
    );
  }
  return (
    <View style={[styles.box, { height }]}>
      <LogoMark size={Math.min(96, height * 0.8)} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  banner: { overflow: 'hidden', alignSelf: 'stretch' },
});

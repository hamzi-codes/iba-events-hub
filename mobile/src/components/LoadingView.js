import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { palette } from '../theme/theme';
import { LogoMark } from './LogoMark';

// Loading screen: our mark with a gentle pulse and three dots. The pulse is switched off when the
// phone has "reduce motion" turned on.
export default function LoadingView({ message }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const [still, setStill] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => active && setStill(!!v)).catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });
  const dot = (delay) =>
    pulse.interpolate({ inputRange: [0, 1], outputRange: delay ? [0.35, 1] : [1, 0.35] });

  return (
    <View style={styles.center} accessibilityLabel="Loading" accessibilityRole="progressbar">
      <Animated.View style={{ transform: [{ scale: still ? 1 : scale }] }}>
        <LogoMark size={84} />
      </Animated.View>
      <View style={styles.dots}>
        <Animated.View style={[styles.dot, { opacity: still ? 1 : dot(0) }]} />
        <Animated.View style={[styles.dot, { opacity: still ? 0.6 : 0.7 }]} />
        <Animated.View style={[styles.dot, { opacity: still ? 0.35 : dot(1) }]} />
      </View>
      {message ? <Text style={styles.text}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: palette.background },
  dots: { flexDirection: 'row', marginTop: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.accent, marginHorizontal: 4 },
  text: { marginTop: 14, textAlign: 'center', color: palette.textMuted },
});

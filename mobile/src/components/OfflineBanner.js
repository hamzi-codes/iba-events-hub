import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatTime } from '../utils/dates';
import { useOffline } from '../utils/offlineCache';

// S2-24: "No internet. Showing what was last loaded (updated 5:12 PM)". It disappears by itself
// when a request works again.
export default function OfflineBanner() {
  const { offline, updatedAt } = useOffline();
  const insets = useSafeAreaInsets();
  if (!offline) return null;
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }]} accessibilityRole="alert" testID="offline-banner">
      <Text style={styles.text}>
        {updatedAt ? `No internet. Showing what was last loaded (updated ${formatTime(updatedAt)})` : 'No internet. Check your connection and try again.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: '#5E4500', paddingHorizontal: 16, paddingBottom: 6 },
  text: { color: '#FFF4D6', fontSize: 12 },
});

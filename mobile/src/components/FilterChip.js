import React from 'react';
import { StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { fonts, palette } from '../theme/theme';

// Round filter chip: white when off, soft blue with a blue edge when on.
export default function FilterChip({ selected, style, ...rest }) {
  return (
    <Chip
      mode="flat"
      selected={selected}
      showSelectedOverlay
      style={[styles.chip, selected && styles.on, style]}
      textStyle={styles.text}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  chip: { marginRight: 6, marginBottom: 6, backgroundColor: palette.surface, borderRadius: 999, borderWidth: 1, borderColor: palette.outlineSoft },
  on: { backgroundColor: palette.primarySoft, borderColor: palette.primary },
  text: { fontFamily: fonts.medium, fontSize: 13, color: palette.primaryDark },
});

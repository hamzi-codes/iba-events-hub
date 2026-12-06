import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from 'react-native-paper';

import { fonts, palette } from '../theme/theme';

// Small outlined chips for event categories (topics like Tech or Sports), at most 3, in the
// order the API sends them (Sprint 2 doc 8.1). Pass onPress(category) to make them tappable
// (opens the Category events list). Never use these for society, school or department:
// that is the "Organised by" kind.
export default function CategoryChips({ categories, onPress, testID }) {
  const list = (categories || []).slice(0, 3);
  if (list.length === 0) return null;
  return (
    <View style={styles.row} testID={testID}>
      {list.map((c) => (
        <Chip
          key={c.key}
          compact
          mode="flat"
          onPress={onPress ? () => onPress(c) : undefined}
          style={styles.chip}
          textStyle={styles.text}
          testID={`category-chip-${c.key}`}
        >
          {c.name}
        </Chip>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  chip: { marginRight: 6, marginBottom: 4, backgroundColor: palette.primarySoft, borderRadius: 999 },
  text: { fontSize: 12, fontFamily: fonts.medium, color: palette.primaryDark },
});

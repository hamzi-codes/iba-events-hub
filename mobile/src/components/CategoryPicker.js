import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip, HelperText, Text, useTheme } from 'react-native-paper';

import { getEventCategories } from '../api/discover';
import useLoad from '../hooks/useLoad';
import { fonts } from '../theme/theme';

// S2-25: optional "Category (up to 3)" under Event type. GET /settings/event-categories.
// Tap a chip to choose or un-choose it. When 3 are chosen the others are disabled and the
// hint "Up to 3 categories" shows. The value is a list of category keys.
const MAX = 3;

export default function CategoryPicker({ value, onChange, error }) {
  const theme = useTheme();
  const { data, error: loadError, loading, reload } = useLoad(getEventCategories, []);
  const full = value.length >= MAX;

  const toggle = (key) => onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);

  return (
    <View style={styles.wrapper} testID="category-picker">
      <Text style={styles.label}>Category (up to 3):</Text>
      {loading ? <Text style={{ color: theme.colors.onSurfaceVariant }}>Loading categories</Text> : null}
      {loadError ? (
        <Text style={{ color: theme.colors.error }} onPress={reload}>
          Categories could not be loaded. Tap to try again. You can still continue without one.
        </Text>
      ) : null}
      <View style={styles.row}>
        {(data || []).map((c) => {
          const selected = value.includes(c.key);
          return (
            <Chip
              key={c.key}
              selected={selected}
              showSelectedCheck
              mode={selected ? 'flat' : 'outlined'}
              disabled={!selected && full}
              onPress={() => toggle(c.key)}
              style={styles.chip}
              testID={`pick-category-${c.key}`}
            >
              {c.name}
            </Chip>
          );
        })}
      </View>
      {full ? <HelperText type="info">Up to 3 categories</HelperText> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  label: { marginBottom: 6, fontFamily: fonts.semibold },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { marginRight: 6, marginBottom: 6 },
});

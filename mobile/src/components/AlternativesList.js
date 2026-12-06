import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, RadioButton, Text, useTheme } from 'react-native-paper';

import { formatDay, formatTime } from '../utils/dates';
import { fonts, palette } from '../theme/theme';

// S2-20: under the conflict message, up to 3 other options (CNF-03). Pick one and tap
// "Use selected option": the venue, date and times in the form change to that option.
const LABELS = {
  LATER_SAME_VENUE: 'Later at the same venue',
  OTHER_VENUE: 'Same time, another venue',
  EARLIER_SAME_VENUE: 'Earlier at the same venue',
};

export default function AlternativesList({ alternatives, onUse, testID }) {
  const theme = useTheme();
  const [picked, setPicked] = useState(null);
  const list = (alternatives || []).slice(0, 3);

  // A new list (the form changed) means the old choice no longer applies.
  useEffect(() => {
    setPicked(null);
  }, [alternatives]);

  if (list.length === 0) return null;
  return (
    <View style={[styles.box, { borderColor: theme.colors.outline }]} testID={testID}>
      <Text style={styles.title}>Other options</Text>
      <RadioButton.Group onValueChange={setPicked} value={picked === null ? '' : String(picked)}>
        {list.map((alt, index) => (
          <RadioButton.Item
            key={`${alt.type}-${alt.venueId}-${alt.startAt}`}
            value={String(index)}
            position="leading"
            label={`${LABELS[alt.type] || 'Option'}\n${alt.venueName}, ${formatDay(alt.startAt)}, ${formatTime(alt.startAt)} - ${formatTime(alt.endAt)}`}
            labelStyle={styles.label}
            testID={`alternative-${index}`}
          />
        ))}
      </RadioButton.Group>
      <Button mode="contained" compact disabled={picked === null} onPress={() => onUse(list[Number(picked)])} style={styles.use} testID="use-alternative">
        Use selected option
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 14, padding: 8, marginBottom: 12 },
  title: { fontFamily: fonts.bold, marginLeft: 8, marginTop: 4 },
  label: { textAlign: 'left' },
  use: { alignSelf: 'flex-start', marginLeft: 8, marginBottom: 4 },
});

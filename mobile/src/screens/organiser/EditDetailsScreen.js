import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { getEvent, updateEventDetails } from '../../api/events';
import CategoryPicker from '../../components/CategoryPicker';
import ErrorBanner from '../../components/ErrorBanner';
import FormField from '../../components/FormField';
import LoadingView from '../../components/LoadingView';
import ScreenHeader from '../../components/ScreenHeader';
import useFieldErrors from '../../hooks/useFieldErrors';
import useLoad from '../../hooks/useLoad';
import { formatDay, formatTime } from '../../utils/dates';
import { extraFieldsFor } from '../../utils/eventForm';
import { fonts } from '../../theme/theme';

// S2-18: Edit details of an approved event (SUB-09, CAT-02). PATCH /events/:id/details.
// Only the description, the speaker and the categories can change. Date, venue and capacity
// are locked, because students may already be registered. To change those, cancel the event
// and submit a new one.
function Locked({ label, value }) {
  const theme = useTheme();
  return (
    <View style={styles.locked}>
      <MaterialCommunityIcons name="lock-outline" size={16} color={theme.colors.onSurfaceVariant} />
      <Text style={[styles.lockedLabel, { color: theme.colors.onSurfaceVariant }]}>{label}</Text>
      <Text style={styles.flex}>{value}</Text>
    </View>
  );
}

export default function EditDetailsScreen({ navigation, route }) {
  const theme = useTheme();
  const { eventId } = route.params;
  const loaded = useLoad(() => getEvent(eventId), [eventId]);
  const { errors, setErrors, clearFor } = useFieldErrors();
  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState(null);

  // Fill the form once, when the event has loaded.
  useEffect(() => {
    const ev = loaded.data;
    if (ev && !values) {
      setValues({
        description: ev.description || '',
        speakerName: ev.speakerName || '',
        speakerDesignation: ev.speakerDesignation || '',
        eventCategories: (ev.eventCategories || []).map((c) => c.key),
      });
    }
  }, [loaded.data, values]);

  const event = loaded.data;
  const speaker = event && extraFieldsFor(event.eventType) === 'speaker';
  const change = (changes) => {
    setValues((v) => ({ ...v, ...changes }));
    clearFor(changes);
  };

  async function save() {
    const found = {};
    const description = values.description.trim();
    if (!description) found.description = 'Enter a description of the event.';
    else if (description.length > 2000) found.description = 'The description can have at most 2000 characters.';
    if (speaker && !values.speakerName.trim()) found.speakerName = 'Enter the speaker name.';
    if (speaker && !values.speakerDesignation.trim()) found.speakerDesignation = 'Enter the speaker designation.';
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    const body = { description, eventCategories: values.eventCategories };
    if (speaker) {
      body.speakerName = values.speakerName.trim();
      body.speakerDesignation = values.speakerDesignation.trim();
    }
    setSaving(true);
    try {
      await updateEventDetails(eventId, body);
      navigation.popToTop();
      navigation.navigate('SubmissionDetail', { eventId, notice: 'detailsSaved' });
    } catch (e) {
      if (e.code === 'VALIDATION_ERROR' && e.fields) setErrors(e.fields);
      setProblem(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Edit details" onBack={() => navigation.goBack()} />
      {loaded.loading || (event && !values) ? (
        <LoadingView message="Loading event" />
      ) : loaded.error ? (
        <View style={styles.content}>
          <ErrorBanner message={loaded.error.message} onRetry={loaded.reload} testID="details-load-error" />
        </View>
      ) : event ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ErrorBanner message={problem?.message} testID="details-error" />
          <Text variant="titleMedium" style={styles.title}>
            {event.title}
          </Text>
          <Locked label="Date" value={`${formatDay(event.startAt)} · ${formatTime(event.startAt)} - ${formatTime(event.endAt)}`} />
          <Locked label="Venue" value={event.isOnline ? 'Online' : event.venue?.name || ''} />
          <Locked label="Capacity" value={event.capacity != null ? String(event.capacity) : ''} />
          <Text style={[styles.note, { color: theme.colors.onSurfaceVariant }]} testID="locked-note">
            To change date, venue or capacity, cancel and submit a new event.
          </Text>
          <FormField
            label="Description"
            value={values.description}
            onChangeText={(description) => change({ description })}
            error={errors.description}
            multiline
            numberOfLines={5}
            style={{ minHeight: 110 }}
            testID="details-description"
          />
          {speaker ? (
            <>
              <FormField label="Speaker name" value={values.speakerName} onChangeText={(speakerName) => change({ speakerName })} error={errors.speakerName} testID="details-speakerName" />
              <FormField
                label="Speaker designation"
                value={values.speakerDesignation}
                onChangeText={(speakerDesignation) => change({ speakerDesignation })}
                error={errors.speakerDesignation}
                testID="details-speakerDesignation"
              />
            </>
          ) : null}
          <CategoryPicker value={values.eventCategories} onChange={(eventCategories) => change({ eventCategories })} error={errors.eventCategories} />
          <Button mode="contained" onPress={save} loading={saving} disabled={saving} style={styles.save} contentStyle={styles.saveContent} testID="save-details">
            Save Details
          </Button>
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  title: { fontFamily: fonts.bold, marginBottom: 10 },
  locked: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  lockedLabel: { width: 84, marginLeft: 6 },
  note: { fontSize: 12, marginTop: 4, marginBottom: 16 },
  save: { marginTop: 16 },
  saveContent: { height: 48 },
});

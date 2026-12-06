import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Checkbox, Dialog, Portal, Text } from 'react-native-paper';

import { setEventReminders } from '../api/engagement';
import ErrorBanner from './ErrorBanner';
import { friendlyError } from '../utils/eventState';
import { ensureNotificationPermission, syncLocalReminders } from '../utils/reminders';

// S2-05: Reminders sheet (FR-ENG-04). Checkboxes 15 minutes, 1 hour, 1 day (at most 3),
// Save reminders. The server stores the times, then this phone schedules the notifications.
const OPTIONS = [
  { value: 15, label: '15 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
];

export default function ReminderSheet({ visible, eventId, initial = [], onDismiss, onSaved }) {
  const [chosen, setChosen] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (visible) {
      setChosen(initial);
      setError(null);
      setNotice(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const toggle = (value) => setChosen((c) => (c.includes(value) ? c.filter((v) => v !== value) : [...c, value]));

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const result = await setEventReminders(eventId, chosen);
      let granted = true;
      if (result.offsets.length > 0) granted = await ensureNotificationPermission();
      await syncLocalReminders();
      if (result.offsets.length > 0 && !granted) {
        // The reminders are saved, but the phone will not show notifications.
        setNotice('Reminders saved, but notifications are switched off for this app. Turn them on in your phone settings to get them.');
        onSaved(result.offsets);
        return;
      }
      onSaved(result.offsets);
      onDismiss();
    } catch (e) {
      setError(friendlyError(e)); // e.g. "That reminder time has already passed."
    } finally {
      setBusy(false);
    }
  }

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={busy ? undefined : onDismiss}>
        <Dialog.Title>Remind me</Dialog.Title>
        <Dialog.Content>
          {OPTIONS.map((o) => (
            <Checkbox.Item
              key={o.value}
              label={o.label}
              status={chosen.includes(o.value) ? 'checked' : 'unchecked'}
              onPress={() => toggle(o.value)}
              testID={`reminder-${o.value}`}
            />
          ))}
          <Text style={styles.hint}>Reminders are shown on this phone as notifications.</Text>
          <ErrorBanner message={error} testID="reminder-error" />
          <ErrorBanner message={notice} tone="info" testID="reminder-notice" />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={busy}>
            Close
          </Button>
          <Button mode="contained" onPress={save} loading={busy} disabled={busy} testID="reminder-save">
            Save reminders
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: 8, marginBottom: 8, fontSize: 12 },
});

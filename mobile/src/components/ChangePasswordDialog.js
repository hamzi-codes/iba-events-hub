import React, { useEffect, useState } from 'react';
import { Button, Dialog, Portal } from 'react-native-paper';

import ErrorBanner from './ErrorBanner';
import FormField from './FormField';
import { isValidPassword } from '../utils/validators';

// Change Password (S2-12). Asks for the current password, then the new one twice.
// onSubmit({ currentPassword, newPassword, confirmPassword }) throws an ApiError on failure;
// field errors from the server (fields.currentPassword and so on) show next to the field.
export default function ChangePasswordDialog({ visible, onDismiss, onSubmit }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setCurrent('');
      setNext('');
      setConfirm('');
      setErrors({});
      setFormError(null);
    }
  }, [visible]);

  async function save() {
    const found = {};
    if (!current) found.current = 'Enter your current password.';
    if (!isValidPassword(next)) found.next = 'Use at least 8 characters with at least 1 letter and 1 digit.';
    if (confirm !== next) found.confirm = 'The two passwords do not match.';
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      await onSubmit({ currentPassword: current, newPassword: next, confirmPassword: confirm });
      onDismiss();
    } catch (e) {
      const f = e.fields || {};
      const mapped = {};
      if (f.currentPassword) mapped.current = f.currentPassword;
      if (f.newPassword) mapped.next = f.newPassword;
      if (f.confirmPassword) mapped.confirm = f.confirmPassword;
      setErrors(mapped);
      if (Object.keys(mapped).length === 0) setFormError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={busy ? undefined : onDismiss}>
        <Dialog.Title>Change Password</Dialog.Title>
        <Dialog.Content>
          <ErrorBanner message={formError} testID="change-password-error" />
          <FormField label="Current password" value={current} onChangeText={setCurrent} error={errors.current} secureTextEntry autoCapitalize="none" testID="cp-current" />
          <FormField label="New password" value={next} onChangeText={setNext} error={errors.next} secureTextEntry autoCapitalize="none" testID="cp-new" />
          <FormField label="Confirm new password" value={confirm} onChangeText={setConfirm} error={errors.confirm} secureTextEntry autoCapitalize="none" testID="cp-confirm" />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button mode="contained" onPress={save} loading={busy} disabled={busy} testID="cp-save">
            Change
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

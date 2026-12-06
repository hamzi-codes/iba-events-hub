import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { forgotPassword, resetPassword } from '../../api/auth';
import AuthLayout from '../../components/AuthLayout';
import ErrorBanner from '../../components/ErrorBanner';
import FormField from '../../components/FormField';
import { isValidPassword, validateCode } from '../../utils/validators';
import { fonts } from '../../theme/theme';

// S2-13 (2 of 2): New password (AUT-05). POST /auth/reset-password.
// Same password rule as sign up. INVALID_CODE and CODE_EXPIRED show next to the code box.
// On success the person goes to Login with a note, because the app does not keep the password.
const CODE_MESSAGES = {
  INVALID_CODE: 'That code is not right. Check your email and try again.',
  CODE_EXPIRED: 'That code has expired. Tap "Send a new code" and use the newest email.',
};

export default function ResetPasswordScreen({ navigation, route }) {
  const email = route.params?.email;
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setFormError(null);
    setNotice(null);
    const found = {};
    const codeProblem = validateCode(code);
    if (codeProblem) found.code = codeProblem;
    if (!isValidPassword(password)) found.password = 'Use at least 8 characters with at least 1 letter and 1 digit.';
    if (confirm !== password) found.confirm = 'The two passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      await resetPassword({ email, code, newPassword: password, confirmPassword: confirm });
      navigation.navigate('Login', { email, reset: true });
    } catch (e) {
      const next = {};
      if (CODE_MESSAGES[e.code]) next.code = CODE_MESSAGES[e.code];
      if (e.fields && e.fields.newPassword) next.password = e.fields.newPassword;
      if (e.fields && e.fields.confirmPassword) next.confirm = e.fields.confirmPassword;
      setErrors(next);
      if (Object.keys(next).length === 0) setFormError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendNew() {
    setNotice(null);
    setFormError(null);
    try {
      await forgotPassword({ email });
      setNotice('If that email has an account, a new code is on its way.');
    } catch (e) {
      setFormError(e.message);
    }
  }

  return (
    <AuthLayout>
      <Text variant="titleLarge" style={styles.title}>
        Choose a new password
      </Text>
      <Text style={styles.text}>{`We sent a code to ${email}.`}</Text>
      <ErrorBanner message={formError} testID="reset-error" />
      <ErrorBanner tone="info" message={notice} testID="reset-notice" />
      <FormField
        label="Code"
        placeholder="6-digit code"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        error={errors.code}
        keyboardType="number-pad"
        testID="reset-code"
      />
      <FormField
        label="New password"
        placeholder="New password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        hint="At least 1 letter and 1 digit. Minimum 8 characters"
        secureTextEntry
        autoCapitalize="none"
        testID="reset-password"
      />
      <FormField
        label="Confirm password"
        placeholder="Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        secureTextEntry
        autoCapitalize="none"
        returnKeyType="go"
        onSubmitEditing={submit}
        testID="reset-confirm"
      />
      <Button mode="contained" onPress={submit} loading={busy} disabled={busy} style={styles.button} testID="reset-submit">
        Change password
      </Button>
      <Button mode="text" onPress={sendNew} disabled={busy} testID="reset-resend">
        Send a new code
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  title: { textAlign: 'center', fontFamily: fonts.bold, marginBottom: 12 },
  text: { marginBottom: 12 },
  button: { marginTop: 8 },
});

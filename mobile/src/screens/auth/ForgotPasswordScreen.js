import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { forgotPassword } from '../../api/auth';
import AuthLayout from '../../components/AuthLayout';
import ErrorBanner from '../../components/ErrorBanner';
import FormField from '../../components/FormField';
import { isEmail } from '../../utils/validators';
import { fonts } from '../../theme/theme';

// S2-13 (1 of 2): Forgot password (AUT-05). POST /auth/forgot-password { email }.
// The server gives the same answer for every email, so this screen never says whether the
// account exists. After it, the person enters the code and a new password.
export default function ForgotPasswordScreen({ navigation, route }) {
  const [email, setEmail] = useState(route?.params?.email || '');
  const [emailError, setEmailError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setFormError(null);
    if (!isEmail(email)) {
      setEmailError('Enter a valid email address, for example name@iba.edu.pk.');
      return;
    }
    setEmailError(null);
    const clean = email.trim().toLowerCase();
    setBusy(true);
    try {
      await forgotPassword({ email: clean });
      navigation.navigate('ResetPassword', { email: clean });
    } catch (e) {
      setFormError(e.message); // for example: too many codes requested
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <Text variant="titleLarge" style={styles.title}>
        Reset your password
      </Text>
      <Text style={styles.text}>Enter your IBA email. If it has an account, we send a 6-digit code that works for 30 minutes.</Text>
      <ErrorBanner message={formError} testID="forgot-error" />
      <FormField
        label="Email"
        placeholder="name@iba.edu.pk"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={submit}
        testID="forgot-email"
      />
      <Button mode="contained" onPress={submit} loading={busy} disabled={busy} style={styles.button} testID="forgot-submit">
        Send code
      </Button>
      <Button mode="text" onPress={() => navigation.goBack()} disabled={busy} testID="forgot-back">
        Back to log in
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  title: { textAlign: 'center', fontFamily: fonts.bold, marginBottom: 12 },
  text: { marginBottom: 16 },
  button: { marginTop: 8 },
});

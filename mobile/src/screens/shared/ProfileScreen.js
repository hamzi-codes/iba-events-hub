import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Button, Switch, Text, useTheme } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';

import { changePassword, getPreferences, setPreferences, updateProfile } from '../../api/auth';
import ChangePasswordDialog from '../../components/ChangePasswordDialog';
import ErrorBanner from '../../components/ErrorBanner';
import FormField from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { fonts } from '../../theme/theme';

// Screen 4: Profile (FR-AUT-04). Same screen for every role.
// Shows name, email (read only), role or roles, and Log Out.
// GET /auth/me runs each time the tab opens, so a role changed by an admin shows up
// without logging out again (Section 6.6). POST /auth/logout runs inside logout().
// Sprint 2 (S2-12): the name can be edited (PUT /me/profile), Change Password asks for the
// current one (POST /me/change-password, the server returns a new token), and two switches
// for new event emails and alerts (GET and PUT /me/preferences).

const ROLE_LABELS = {
  student: 'Student',
  organiser: 'Event organiser',
  approver: 'Approving authority',
  admin: 'System administrator',
};

// Every user is also a student, so only show "Student" when it is the only role.
function describeRoles(roles = []) {
  const higher = roles.filter((role) => role !== 'student');
  const shown = higher.length > 0 ? higher : ['student'];
  return shown.map((role) => ROLE_LABELS[role] || role).join(', ');
}

export default function ProfileScreen() {
  const theme = useTheme();
  const { user, refreshUser, logout, replaceToken } = useAuth();
  const [error, setError] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [name, setName] = useState(user ? user.fullName : '');
  const [nameError, setNameError] = useState(null);
  const [savingName, setSavingName] = useState(false);
  const [notice, setNotice] = useState(null);
  const [prefs, setPrefs] = useState(null);
  const [prefsBusy, setPrefsBusy] = useState(false);
  const [changing, setChanging] = useState(false);

  async function saveName() {
    const clean = name.trim();
    if (clean.length < 2 || clean.length > 60) {
      setNameError('Your name must have 2 to 60 characters.');
      return;
    }
    setNameError(null);
    setNotice(null);
    setSavingName(true);
    try {
      await updateProfile({ fullName: clean });
      await refreshUser();
      setNotice('Your name was saved.');
    } catch (e) {
      setNameError((e.fields && e.fields.fullName) || e.message);
    } finally {
      setSavingName(false);
    }
  }

  async function flip(key) {
    if (!prefs || prefsBusy) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next); // show the change at once, put it back if the server refuses
    setPrefsBusy(true);
    try {
      setPrefs(await setPreferences(next));
    } catch (e) {
      setPrefs(prefs);
      setError(e.message);
    } finally {
      setPrefsBusy(false);
    }
  }

  const load = useCallback(async () => {
    setError(null);
    try {
      const me = await refreshUser();
      setName(me.fullName);
      setPrefs(await getPreferences());
    } catch (e) {
      // The details already on screen stay. A 401 is handled by the API client (back to Login).
      setError(e.message);
    }
  }, [refreshUser]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout(); // the root navigator then shows Login
  }

  if (!user) return null;

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Content title="Profile" />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ErrorBanner message={error} onRetry={load} testID="profile-error" />
        <ErrorBanner tone="info" message={notice} testID="profile-notice" />
        <FormField label="Full Name" value={name} onChangeText={setName} error={nameError} testID="profile-name" />
        <Button
          mode="outlined"
          compact
          onPress={saveName}
          loading={savingName}
          disabled={savingName || name.trim() === user.fullName}
          style={styles.saveName}
          testID="profile-save-name"
        >
          Save name
        </Button>
        <FormField label="Email" value={user.email} editable={false} testID="profile-email" />
        <FormField label="Role" value={describeRoles(user.roles)} editable={false} testID="profile-role" />
        <Text style={styles.heading}>Notifications</Text>
        <View style={styles.switchRow}>
          <Text style={styles.flex}>New event emails</Text>
          <Switch value={Boolean(prefs && prefs.newEventEmail)} disabled={!prefs || prefsBusy} onValueChange={() => flip('newEventEmail')} testID="pref-email" />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.flex}>New event alerts in the app</Text>
          <Switch value={Boolean(prefs && prefs.newEventInApp)} disabled={!prefs || prefsBusy} onValueChange={() => flip('newEventInApp')} testID="pref-inapp" />
        </View>
        <Text style={[styles.note, { color: theme.colors.onSurfaceVariant }]}>
          Registration confirmations, decisions on your events and cancellations are always sent. They cannot be switched off.
        </Text>
        <Button mode="outlined" onPress={() => setChanging(true)} style={styles.logout} testID="profile-change-password">
          Change Password
        </Button>
        <Button
          mode="outlined"
          onPress={handleLogout}
          loading={loggingOut}
          disabled={loggingOut}
          style={styles.logout}
          testID="profile-logout"
        >
          Log Out
        </Button>
      </ScrollView>
      <ChangePasswordDialog
        visible={changing}
        onDismiss={() => setChanging(false)}
        onSubmit={async (values) => {
          const result = await changePassword(values);
          await replaceToken(result.token);
          setNotice('Your password was changed.');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 },
  logout: { marginTop: 16 },
  saveName: { alignSelf: 'flex-start', marginBottom: 8 },
  heading: { fontFamily: fonts.bold, marginTop: 16, marginBottom: 4 },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  note: { fontSize: 12, marginTop: 4 },
});

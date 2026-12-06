import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, Text, useTheme } from 'react-native-paper';

import { getNotificationTemplates, saveNotificationTemplate } from '../../api/admin';
import ErrorBanner from '../../components/ErrorBanner';
import FormField from '../../components/FormField';
import LoadingView from '../../components/LoadingView';
import RoleGate from '../../components/RoleGate';
import ScreenHeader from '../../components/ScreenHeader';
import useLoad from '../../hooks/useLoad';
import { NOTIFICATION_LABELS, PLACEHOLDER_NAMES, renderTemplate } from '../../utils/notificationTypes';
import { fonts, palette } from '../../theme/theme';
import FilterChip from '../../components/FilterChip';

// S2-22: Notification wording (ADM-08, Could). GET and PUT /admin/notification-templates.
// Choose the message, edit the subject and text, tap a placeholder to add it at the end,
// read the preview with sample values, then Save. Only the message being edited is sent.
function Content({ navigation }) {
  const theme = useTheme();
  const { data, error, loading, reload } = useLoad(getNotificationTemplates, []);
  const [key, setKey] = useState('NEW_EVENT');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [field, setField] = useState('body'); // where a tapped placeholder goes
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (data && data[key]) {
      setSubject(data[key].subject);
      setBody(data[key].body);
      setProblem(null);
      setNotice(null);
    }
  }, [data, key]);

  const insert = (name) => {
    const token = `{${name}}`;
    if (field === 'subject') setSubject((s) => `${s}${token}`);
    else setBody((b) => `${b}${token}`);
  };

  async function save() {
    setSaving(true);
    setProblem(null);
    setNotice(null);
    try {
      await saveNotificationTemplate(key, { subject, body });
      setNotice('Saved. New emails and alerts use this wording.');
      reload();
    } catch (e) {
      setProblem((e.fields && e.fields[key]) || e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Notification wording" onBack={() => navigation.goBack()} />
      {loading ? (
        <LoadingView message="Loading messages" />
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="wording-error" />
          <Text style={styles.label}>Message</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.keys}>
            {Object.keys(NOTIFICATION_LABELS).map((k) => (
              <FilterChip key={k} selected={key === k} onPress={() => setKey(k)} style={styles.chip} testID={`template-${k}`}>
                {NOTIFICATION_LABELS[k]}
              </FilterChip>
            ))}
          </ScrollView>
          <FormField label="Subject" value={subject} onChangeText={setSubject} onFocus={() => setField('subject')} testID="template-subject" />
          <FormField
            label="Text"
            value={body}
            onChangeText={setBody}
            onFocus={() => setField('body')}
            multiline
            numberOfLines={5}
            style={{ minHeight: 110 }}
            testID="template-body"
          />
          <Text style={styles.label}>{`Add to the ${field === 'subject' ? 'subject' : 'text'}`}</Text>
          <View style={styles.row}>
            {PLACEHOLDER_NAMES.map((name) => (
              <Chip key={name} compact onPress={() => insert(name)} style={styles.chip} testID={`placeholder-${name}`}>
                {`{${name}}`}
              </Chip>
            ))}
          </View>
          <Text style={styles.label}>Preview</Text>
          <View style={[styles.preview, { borderColor: theme.colors.outline }]} testID="template-preview">
            <Text style={styles.previewSubject}>{renderTemplate(subject)}</Text>
            <Text>{renderTemplate(body)}</Text>
          </View>
          <ErrorBanner message={problem} testID="wording-problem" />
          <ErrorBanner tone="info" message={notice} testID="wording-notice" />
          <Button mode="contained" onPress={save} loading={saving} disabled={saving} style={styles.save} testID="template-save">
            Save
          </Button>
        </ScrollView>
      )}
    </View>
  );
}

export default function NotificationWordingScreen(props) {
  return (
    <RoleGate roles={['admin']}>
      <Content {...props} />
    </RoleGate>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  label: { fontFamily: fonts.semibold, marginTop: 8, marginBottom: 6 },
  keys: { marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { marginRight: 6, marginBottom: 6 },
  preview: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 12 },
  previewSubject: { fontFamily: fonts.bold, marginBottom: 4 },
  save: { marginTop: 8 },
});

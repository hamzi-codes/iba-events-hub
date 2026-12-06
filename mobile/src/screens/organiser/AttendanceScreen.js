import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Button, Checkbox, Text, useTheme } from 'react-native-paper';

import { finaliseAttendance, getAttendance, saveAttendance, sendRemainingCertificates } from '../../api/attendance';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingView from '../../components/LoadingView';
import ScreenHeader from '../../components/ScreenHeader';
import useLoad from '../../hooks/useLoad';
import useBottomInset from '../../utils/useBottomInset';
import { friendlyError } from '../../utils/eventState';
import { fonts, palette } from '../../theme/theme';

// S2-16: Attendance sheet (FR-ATT-02, 03, FR-CRT-01).
// Tick who came, Save Attendance, then Finish and Send Certificates. Once finished the sheet is
// locked. The server sends certificates in batches of 20; "Send remaining certificates" asks for the next batch.
export default function AttendanceScreen({ navigation, route }) {
  const theme = useTheme();
  const bottomInset = useBottomInset();
  const { eventId, title } = route.params;
  const { data, error, loading, refreshing, reload, refresh } = useLoad(() => getAttendance(eventId), [eventId]);
  const [present, setPresent] = useState([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [progress, setProgress] = useState(null); // { sent, failed, pending }

  useEffect(() => {
    if (data) setPresent(data.students.filter((s) => s.attended).map((s) => s.userId));
  }, [data]);

  const locked = Boolean(data && data.finalised);
  const allSelected = Boolean(data && data.students.length > 0 && present.length === data.students.length);
  const selectAll = () => setPresent(allSelected ? [] : data.students.map((st) => st.userId));
  const toggle = (id) => setPresent((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function run(task) {
    setBusy(true);
    setProblem(null);
    setNotice(null);
    try {
      await task();
    } catch (e) {
      setProblem(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      await saveAttendance(eventId, present);
      setNotice('Attendance saved.');
      refresh();
    });

  const finish = () =>
    run(async () => {
      // Save the latest ticks first, so the certificates match what is on screen.
      await saveAttendance(eventId, present);
      const result = await finaliseAttendance(eventId);
      setProgress(result.certificates);
      setConfirming(false);
      setNotice(`Attendance finished. ${result.presentCount} certificate${result.presentCount === 1 ? '' : 's'} issued.`);
      refresh();
    });

  const sendMore = () =>
    run(async () => {
      setProgress(await sendRemainingCertificates(eventId));
    });

  const header = (
    <View>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {data ? (
        <Text style={[styles.bar, { backgroundColor: theme.colors.secondaryContainer }]} testID="attendance-bar">
          {`${present.length} of ${data.registeredCount} present`}
        </Text>
      ) : null}
      {data && !locked && data.students.length > 0 ? (
        <Button compact mode="text" onPress={selectAll} disabled={busy} style={styles.selectAll} testID="select-all">
          {allSelected ? 'Clear all' : 'Select all'}
        </Button>
      ) : null}
      {locked ? <ErrorBanner tone="info" message="Attendance is finished and cannot be changed." testID="attendance-locked" /> : null}
      <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="attendance-error" />
      <ErrorBanner message={problem} testID="attendance-problem" />
      {notice ? <ErrorBanner tone="info" message={notice} testID="attendance-notice" /> : null}
      {progress ? (
        <Text style={styles.progress} testID="certificate-progress">
          {`Certificates: ${progress.sent} sent, ${progress.failed} failed, ${progress.pending} waiting.`}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Attendance" onBack={() => navigation.goBack()} />
      <FlatList
        data={loading || !data ? [] : data.students}
        keyExtractor={(item) => item.userId}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? <LoadingView message="Loading attendance" /> : error ? null : <EmptyState icon="account-multiple-outline" message="No one is registered for this event." testID="attendance-empty" />
        }
        renderItem={({ item }) => (
          <Checkbox.Item
            label={`${item.fullName}\n${item.email}`}
            status={present.includes(item.userId) ? 'checked' : 'unchecked'}
            onPress={() => !locked && toggle(item.userId)}
            disabled={locked || busy}
            position="leading"
            labelStyle={styles.label}
            testID={`attendance-row-${item.userId}`}
          />
        )}
      />
      <View style={[styles.footer, { borderTopColor: theme.colors.outline, paddingBottom: 12 + bottomInset }]}>
        {locked ? (
          <Button mode="contained" onPress={sendMore} loading={busy} disabled={busy} testID="send-remaining">
            Send remaining certificates
          </Button>
        ) : (
          <>
            <Button mode="outlined" onPress={save} loading={busy} disabled={busy || !data} style={styles.footerButton} testID="save-attendance">
              Save Attendance
            </Button>
            <Button
              mode="contained"
              onPress={() => setConfirming(true)}
              disabled={busy || !data || present.length === 0}
              style={styles.footerButton}
              testID="finish-attendance"
            >
              Finish and Send Certificates
            </Button>
          </>
        )}
      </View>
      <ConfirmDialog
        visible={confirming}
        title="Finish attendance?"
        message={`Certificates will be emailed to ${present.length} student${present.length === 1 ? '' : 's'}. You cannot change attendance after this.`}
        confirmLabel="Finish and Send"
        cancelLabel="Not yet"
        busy={busy}
        error={problem}
        onConfirm={finish}
        onDismiss={() => setConfirming(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24 },
  title: { fontFamily: fonts.bold, fontSize: 16, marginBottom: 8 },
  bar: { padding: 10, borderRadius: 12, marginBottom: 8, overflow: 'hidden' },
  progress: { marginBottom: 8 },
  selectAll: { alignSelf: 'flex-start' },
  label: { textAlign: 'left' },
  footer: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  footerButton: { marginBottom: 8 },
});

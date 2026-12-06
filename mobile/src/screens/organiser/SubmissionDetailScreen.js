import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

import { cancelEvent, deleteDraft, getEvent, submitDraft } from '../../api/events';
import ConfirmDialog from '../../components/ConfirmDialog';
import ErrorBanner from '../../components/ErrorBanner';
import HistoryTimeline from '../../components/HistoryTimeline';
import InfoRow from '../../components/InfoRow';
import LoadingView from '../../components/LoadingView';
import ScreenHeader from '../../components/ScreenHeader';
import StatusPill from '../../components/StatusPill';
import { useAuth } from '../../context/AuthContext';
import { useEventForm } from '../../context/EventFormContext';
import useLoad from '../../hooks/useLoad';
import { formatDay, formatTime } from '../../utils/dates';
import { fonts } from '../../theme/theme';

// Screen 13: Submission detail (SUB-07, 08, 10, APR-08). GET /events/:id.
// Status, the details, the history timeline (who, role, when, comment), then
//   Edit and Resubmit  (only when Changes Requested)
//   Cancel Event       (Pending, Changes Requested or Approved) -> screen 15, the cancel sheet
// Sprint 2 adds the Registrations button on an approved event that needs registration (S2-15).
// Sprint 2 adds Duplicate (S2-19): opens the new event form filled in, with date and times empty.
const NOTICES = {
  submitted: 'Submitted for approval. The event stays hidden from students until it is approved.',
  resubmitted: 'Changes saved and sent for approval again.',
  draftSaved: 'Draft saved. Only you and the other organisers of this organisation can see it.',
  detailsSaved: 'Details saved.',
};

export default function SubmissionDetailScreen({ navigation, route }) {
  const theme = useTheme();
  const { user } = useAuth();
  const { startDuplicate } = useEventForm();
  const { eventId, notice } = route.params;
  const { data: event, error, loading, refreshing, reload, refresh } = useLoad(() => getEvent(eventId), [eventId]);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  const [draftBusy, setDraftBusy] = useState(false);
  const [draftError, setDraftError] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const isDraft = event?.status === 'DRAFT';
  const canEdit = event?.status === 'CHANGES_REQUESTED';
  const canCancel = event && ['PENDING', 'CHANGES_REQUESTED', 'APPROVED'].includes(event.status);
  const approved = event?.status === 'APPROVED';
  const speaker = event?.speakerName ? [event.speakerName, event.speakerDesignation].filter(Boolean).join(', ') : '';

  const submitNow = async () => {
    setDraftBusy(true);
    setDraftError(null);
    try {
      await submitDraft(eventId);
      navigation.setParams({ notice: 'submitted' });
      reload();
    } catch (e) {
      // Missing fields come back as VALIDATION_ERROR with a field list.
      setDraftError(e.code === 'VALIDATION_ERROR' ? `${e.message} Open the draft to fix it.` : e.message);
    } finally {
      setDraftBusy(false);
    }
  };

  const removeDraft = async () => {
    setDraftBusy(true);
    setDraftError(null);
    try {
      await deleteDraft(eventId);
      setDeleteOpen(false);
      navigation.popToTop();
    } catch (e) {
      setDraftError(e.message);
      setDeleteOpen(false);
    } finally {
      setDraftBusy(false);
    }
  };

  const confirmCancel = async (reason) => {
    setCancelling(true);
    setCancelError(null);
    try {
      await cancelEvent(eventId, { reason });
      setCancelOpen(false);
      reload();
    } catch (e) {
      setCancelError(e.message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Event" onBack={() => navigation.goBack()} />
      {loading ? (
        <LoadingView message="Loading event" />
      ) : (
        <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
          <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="detail-error" />
          {notice && NOTICES[notice] && event ? <ErrorBanner tone="info" message={NOTICES[notice]} testID="detail-notice" /> : null}
          {event ? (
            <>
              <StatusPill status={event.status} testID="detail-status" />
              <Text variant="titleLarge" style={styles.title} testID="detail-title">
                {event.title}
              </Text>
              <InfoRow label="Organiser" value={event.organisationName} />
              <InfoRow label="Type" value={event.eventType} />
              <InfoRow label="When" value={`${formatDay(event.startAt)} · ${formatTime(event.startAt)} - ${formatTime(event.endAt)}`} />
              <InfoRow label="Venue" value={event.isOnline ? 'Online' : event.venue?.name} />
              <InfoRow label="Capacity" value={event.capacity != null ? String(event.capacity) : ''} />
              {event.registrationRequired ? <InfoRow label="Registered" value={String(event.registeredCount || 0)} /> : null}
              <InfoRow label="Speaker" value={speaker} />
              <InfoRow label="Presenter" value={event.presenterName} />
              <InfoRow label="Thesis" value={event.thesisTitle} />
              <InfoRow label="Supervisor" value={event.supervisorName} />

              <Text style={styles.heading}>History</Text>
              <HistoryTimeline history={event.history || []} currentUserId={user?.id} />

              {approved && event.registrationRequired ? (
                <Button
                  mode="outlined"
                  icon="account-multiple-outline"
                  onPress={() => navigation.navigate('RegistrationsList', { eventId, title: event.title })}
                  style={styles.button}
                  contentStyle={styles.buttonContent}
                  testID="open-registrations"
                >
                  {`Registrations (${event.registeredCount || 0})`}
                </Button>
              ) : null}
              {approved && event.attendanceEnabled && new Date(event.startAt) <= new Date() ? (
                <Button
                  mode="outlined"
                  icon="clipboard-check-outline"
                  onPress={() => navigation.navigate('Attendance', { eventId, title: event.title })}
                  style={styles.button}
                  contentStyle={styles.buttonContent}
                  testID="open-attendance"
                >
                  Attendance
                </Button>
              ) : null}
              <ErrorBanner message={draftError} testID="draft-action-error" />
              {isDraft ? (
                <>
                  <Button mode="contained" onPress={submitNow} loading={draftBusy} disabled={draftBusy} style={styles.button} contentStyle={styles.buttonContent} testID="submit-draft">
                    Submit for Approval
                  </Button>
                  <Button mode="outlined" onPress={() => navigation.navigate('EditEvent', { eventId })} disabled={draftBusy} style={styles.button} contentStyle={styles.buttonContent} testID="edit-draft">
                    Edit Draft
                  </Button>
                  <Button mode="outlined" textColor={theme.colors.error} onPress={() => setDeleteOpen(true)} disabled={draftBusy} style={styles.button} contentStyle={styles.buttonContent} testID="delete-draft">
                    Delete Draft
                  </Button>
                </>
              ) : null}
              {approved ? (
                <Button mode="outlined" icon="pencil-outline" onPress={() => navigation.navigate('EditDetails', { eventId })} style={styles.button} contentStyle={styles.buttonContent} testID="edit-details">
                  Edit Details
                </Button>
              ) : null}
              {canEdit ? (
                <Button mode="outlined" onPress={() => navigation.navigate('EditEvent', { eventId })} style={styles.button} contentStyle={styles.buttonContent} testID="edit-resubmit">
                  Edit and Resubmit
                </Button>
              ) : null}
              <Button
                mode="outlined"
                icon="content-copy"
                onPress={() => {
                  startDuplicate(event);
                  navigation.navigate('NewEventBasics');
                }}
                style={styles.button}
                contentStyle={styles.buttonContent}
                testID="duplicate-event"
              >
                Duplicate
              </Button>
              {canCancel ? (
                <Button
                  mode="outlined"
                  textColor={theme.colors.error}
                  onPress={() => {
                    setCancelError(null);
                    setCancelOpen(true);
                  }}
                  style={styles.button}
                  contentStyle={styles.buttonContent}
                  testID="cancel-event"
                >
                  Cancel Event
                </Button>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      )}
      <ConfirmDialog
        visible={deleteOpen}
        title="Delete this draft?"
        message="The draft is removed for good. This cannot be undone."
        confirmLabel="Delete Draft"
        cancelLabel="Keep it"
        busy={draftBusy}
        onConfirm={removeDraft}
        onDismiss={() => setDeleteOpen(false)}
      />
      <ConfirmDialog
        visible={cancelOpen}
        title="Cancel this event?"
        message={approved ? 'Students will see that this event was cancelled.' : 'The venue slot will be free again.'}
        reasonLabel={approved ? 'Reason? (Required)' : 'Reason (optional)'}
        reasonPlaceholder="e.g. Speaker unavailable"
        minLength={approved ? 10 : 0}
        confirmLabel="Cancel Event"
        cancelLabel="Keep event"
        busy={cancelling}
        error={cancelError}
        onConfirm={confirmCancel}
        onDismiss={() => setCancelOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  title: { fontFamily: fonts.bold, marginVertical: 10 },
  heading: { fontFamily: fonts.bold, marginTop: 18, marginBottom: 10, fontSize: 16 },
  button: { marginTop: 10 },
  buttonContent: { height: 46 },
});

import { useState } from 'react';

import { saveDraft } from '../api/events';
import { useEventForm } from '../context/EventFormContext';
import { buildDraftPayload, mapServerFields, validateDraft } from '../utils/eventForm';

// "Save as draft" (S2-17). Needs only a title and the organisation. POST /events with saveAsDraft.
// On success the form is cleared and the draft opens in My submissions. Field errors are returned
// so the screen can show them next to the fields. A server error keeps everything typed (NFR-REL-03).
export default function useSaveDraft(navigation, setErrors) {
  const { form, startNew } = useEventForm();
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState(null);

  async function run() {
    if (saving) return;
    setProblem(null);
    const found = validateDraft(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // The title and organisation sit on step 1, so also say it in words.
      setProblem({ message: Object.values(found).join(' ') });
      return;
    }
    setSaving(true);
    try {
      const draft = await saveDraft(buildDraftPayload(form));
      startNew();
      navigation.popToTop();
      navigation.navigate('SubmissionDetail', { eventId: draft.id, notice: 'draftSaved' });
    } catch (error) {
      if (error.code === 'VALIDATION_ERROR' && error.fields) setErrors(mapServerFields(error.fields));
      setProblem(error);
    } finally {
      setSaving(false);
    }
  }

  return { saveDraft: run, savingDraft: saving, draftProblem: problem };
}

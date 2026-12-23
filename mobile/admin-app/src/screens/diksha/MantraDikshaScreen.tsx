import React, { useState } from 'react';
import { Button, confirm, DateField, Facts, Group, Initials, ListView, PersonHeader, Row, Sheet, Status, TextField, toast, useForm, useList } from '../../components/ui';
import { useInbox } from '../../context/InboxContext';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import type { Tone } from '../../theme';
import { MantraDikshaRegistration } from '../../types';
import { errorText, formatDate, formatDateTime, parseDate } from '../../utils/format';

type State = NonNullable<MantraDikshaRegistration['status']>;

const STATE: Record<State, { label: string; tone: Tone }> = {
  pending: { label: 'Waiting', tone: 'warning' },
  under_review: { label: 'Being reviewed', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Declined', tone: 'error' },
};

const stateOf = (r: MantraDikshaRegistration): State => r.status || 'pending';

export function MantraDikshaScreen() {
  const { canAny } = usePermissions();
  const { refresh: refreshInbox } = useInbox();
  const list = useList<MantraDikshaRegistration>('/mantra-diksha', 'Diksha applications');
  const [item, setItem] = useState<MantraDikshaRegistration | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const form = useForm({ ceremony: '', notes: '', owner: '' });
  const mayDecide = canAny('mantraDiksha', ['edit', 'approve']);

  const show = (next: MantraDikshaRegistration) => {
    setItem(next);
    setProblem(null);
    form.start({ ceremony: next.ceremonyDate || '', notes: next.internalNotes || '', owner: next.assignedToName || '' });
    setOpen(true);
  };

  const save = async (key: string, status: State, done: string) => {
    if (!item) return;
    setBusy(key);
    setProblem(null);
    try {
      await api.put(`/mantra-diksha/${item._id}`, {
        status,
        internalNotes: form.values.notes,
        assignedToName: form.values.owner,
        ceremonyDate: form.values.ceremony || undefined,
        notifyApplicant: key === 'approved' || key === 'rejected',
      });
      setOpen(false);
      toast(done);
      list.reload();
      refreshInbox();
    } catch (error) {
      setProblem(errorText(error, 'Nothing was saved or sent. Check your connection and try again.'));
    } finally {
      setBusy(null);
    }
  };

  const decide = async (approve: boolean) => {
    if (!item) return;
    const told = item.email ? `An email goes to ${item.email} straight away.` : `They gave no email address, so please call them on ${item.mobileNumber}.`;
    const ceremony = approve ? `${form.values.ceremony ? `Ceremony: ${formatDateTime(form.values.ceremony)}` : 'No ceremony date is set yet.'}\n\n` : '';
    const yes = await confirm({
      title: approve ? `Approve ${item.fullName} for Mantra Diksha?` : `Decline ${item.fullName}’s application?`,
      message: `${ceremony}${told}`,
      confirmLabel: approve ? 'Approve' : 'Decline',
      destructive: !approve,
    });
    if (yes) save(approve ? 'approved' : 'rejected', approve ? 'approved' : 'rejected', approve ? `${item.fullName} is approved` : 'Application declined');
  };

  const state = item ? stateOf(item) : 'pending';
  return (
    <>
      <ListView
        list={list}
        what="Diksha applications"
        filters={(Object.keys(STATE) as State[]).map((id) => ({ id, label: STATE[id].label, test: (r: MantraDikshaRegistration) => stateOf(r) === id }))}
        searchOf={(r) => `${r.fullName} ${r.mobileNumber} ${r.email || ''} ${r.nationality || ''}`}
        searchHint="Search by name or phone"
        sort={(a, b) => (parseDate(a.registrationDate || a.createdAt)?.getTime() || 0) - (parseDate(b.registrationDate || b.createdAt)?.getTime() || 0)}
        renderRow={(r) => (
          <Row
            lead={<Initials name={r.fullName} />}
            title={r.fullName}
            lines={[r.mobileNumber, `Applied ${formatDate(r.registrationDate || r.createdAt)}`]}
            status={r.ceremonyDate ? <Status label={`Ceremony ${formatDate(r.ceremonyDate)}`} tone="brand" /> : undefined}
            onPress={() => show(r)}
          />
        )}
        empty={{ icon: 'meditation', title: 'No Diksha applications yet', text: 'Applications from the app and website appear here.' }}
      />
      <Sheet
        visible={open}
        title="Diksha application"
        onClose={() => setOpen(false)}
        dirty={form.dirty}
        busy={!!busy}
        error={problem}
        footer={
          item && mayDecide ? (
            state === 'approved' || state === 'rejected' ? (
              <>
                <Button title={state === 'approved' ? 'Decline' : 'Approve'} variant={state === 'approved' ? 'danger' : 'secondary'} onPress={() => decide(state !== 'approved')} loading={busy === 'approved' || busy === 'rejected'} disabled={busy === 'save'} />
                <Button title="Save changes" onPress={() => save('save', state, 'Changes saved')} loading={busy === 'save'} disabled={!form.dirty} grow />
              </>
            ) : (
              <>
                <Button title="Decline" variant="danger" onPress={() => decide(false)} loading={busy === 'rejected'} disabled={!!busy && busy !== 'rejected'} grow />
                <Button title="Approve" icon="check" onPress={() => decide(true)} loading={busy === 'approved'} disabled={!!busy && busy !== 'approved'} grow />
              </>
            )
          ) : undefined
        }
      >
        {item ? (
          <>
            <PersonHeader name={item.fullName} line={`Applied ${formatDate(item.registrationDate || item.createdAt)}`} phone={item.mobileNumber} whatsapp={item.whatsappNumber} email={item.email} status={<Status {...STATE[state]} />} />
            <Facts
              items={[
                { label: 'Born', value: formatDate(item.dateOfBirth) },
                { label: 'Gender', value: item.gender },
                { label: 'Nationality', value: item.nationality },
                { label: 'Earlier Diksha', value: item.previousDiksha },
                { label: 'Path', value: item.spiritualPath, long: true },
                { label: 'Why they are asking', value: item.spiritualIntent, long: true },
              ]}
            />
            <Group title="For the team">
              <DateField label="Ceremony date and time" withTime value={form.values.ceremony} onChange={(v) => form.set('ceremony', v)} hint="Included in the approval email." locked={!mayDecide} />
              <TextField label="Looked after by" value={form.values.owner} onChange={(v) => form.set('owner', v)} locked={!mayDecide} />
              <TextField label="Team note" value={form.values.notes} onChange={(v) => form.set('notes', v)} multiline hint="Only the team can read this." locked={!mayDecide} />
              {mayDecide && state === 'pending' ? <Button title="Mark as being reviewed" icon="eye-outline" variant="secondary" onPress={() => save('review', 'under_review', 'Marked as being reviewed')} loading={busy === 'review'} /> : null}
              {mayDecide && state === 'under_review' && form.dirty ? <Button title="Save without deciding" variant="secondary" onPress={() => save('save', state, 'Changes saved')} loading={busy === 'save'} /> : null}
            </Group>
          </>
        ) : null}
      </Sheet>
    </>
  );
}

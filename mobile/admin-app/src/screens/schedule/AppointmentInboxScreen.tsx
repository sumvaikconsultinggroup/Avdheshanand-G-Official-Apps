import React, { useState } from 'react';
import { Button, confirm, DateField, DateLeaf, Facts, Group, ListView, PersonHeader, Row, Sheet, Status, TextField, toast, useForm, useList } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useInbox } from '../../context/InboxContext';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import type { Tone } from '../../theme';
import { ScheduleRegistration } from '../../types';
import { errorText, formatDate, formatDayDate, parseDate, relativeDayInline, toYmd } from '../../utils/format';

type State = ScheduleRegistration['status'];

const STATE: Record<State, { label: string; tone: Tone }> = {
  Pending: { label: 'Waiting', tone: 'warning' },
  Approved: { label: 'Approved', tone: 'success' },
  Rejected: { label: 'Declined', tone: 'error' },
};

const text = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');
const dateOf = (item: ScheduleRegistration) => (item.reschedule && item.rescheduleDate) || item.requestedSchedule?.eventDate;
const blank = { time: '', place: '', notes: '', newDate: '' };

/** Requests to meet Swami ji. Every decision here is sent to the devotee straight away. */
export function AppointmentInboxScreen() {
  const { admin } = useAuth();
  const { canAny } = usePermissions();
  const { refresh: refreshInbox } = useInbox();
  const list = useList<ScheduleRegistration>('/scheduleRegistration', 'meeting requests');
  const [item, setItem] = useState<ScheduleRegistration | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const form = useForm(blank);
  const mayDecide = canAny('schedule', ['edit', 'approve']);

  const show = (next: ScheduleRegistration) => {
    setItem(next);
    setProblem(null);
    form.start({
      time: text(next.requestedSchedule?.eventTime) || text(next.preferedTime),
      place: text(next.requestedSchedule?.eventLocation),
      notes: next.internalNotes || '',
      newDate: '',
    });
    setOpen(true);
  };

  const name = text(item?.name) || 'This person';
  const reach = [item?.email && `email (${item.email})`, item?.phone && `WhatsApp (${item.phone})`].filter(Boolean).join(' and ') || 'the contact details they gave';
  const { time, place, notes, newDate } = form.values;
  const owner = admin?.username || admin?.name || 'PA Team';

  const send = async (key: string, body: object, done: string) => {
    if (!item) return;
    setBusy(key);
    setProblem(null);
    try {
      await api.put(`/scheduleRegistration/${item._id}`, body);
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

  const approve = async () => {
    const again = item?.status === 'Approved';
    const yes = await confirm({
      title: again ? `Send ${name} the new details?` : `Approve ${name}’s meeting?`,
      message: `${[formatDayDate(item && dateOf(item)), time || 'No time set', place || 'No place set'].filter(Boolean).join('\n')}\n\nThey will be told straight away by ${reach}.`,
      confirmLabel: again ? 'Send details' : 'Approve and tell them',
    });
    if (yes) {
      send('approve', { status: 'Approved', assignedTo: owner, internalNotes: notes, requestedSchedule: { eventTime: time, eventLocation: place } }, `Approved. ${name} is being told.`);
    }
  };

  const decline = async () => {
    const yes = await confirm({
      title: `Decline ${name}’s request?`,
      message: `They will be told straight away by ${reach}. Your team note is not shared with them.`,
      confirmLabel: 'Decline and tell them',
      destructive: true,
    });
    if (yes) send('decline', { status: 'Rejected', assignedTo: owner, internalNotes: notes }, `Declined. ${name} is being told.`);
  };

  const move = async () => {
    const date = parseDate(newDate);
    if (!date) return;
    const yes = await confirm({
      title: `Move the meeting to ${formatDate(newDate)}?`,
      message: `${name} will be told about the new date straight away by ${reach}.`,
      confirmLabel: 'Move and tell them',
    });
    if (!yes) return;
    // The server stores the day itself, so it is sent as midnight UTC of the chosen day.
    const iso = new Date(newDate).toISOString();
    send('move', { reschedule: true, rescheduleDate: iso, requestedSchedule: { eventDate: iso, eventTime: time, eventLocation: place }, internalNotes: notes, assignedTo: owner }, `Moved to ${formatDate(newDate)}. ${name} is being told.`);
  };

  const detailsChanged = !!item && (time !== (text(item.requestedSchedule?.eventTime) || text(item.preferedTime)) || place !== text(item.requestedSchedule?.eventLocation));
  const noteChanged = !!item && notes !== (item.internalNotes || '');

  return (
    <>
      <ListView
        list={list}
        what="meeting requests"
        filters={(['Pending', 'Approved', 'Rejected'] as State[]).map((id) => ({ id, label: STATE[id].label, test: (r: ScheduleRegistration) => r.status === id }))}
        searchOf={(r) => [r.name, r.phone, r.email, r.purpose, r.requestedSchedule?.eventLocation, r.requestedSchedule?.baseLocation].map(text).join(' ')}
        searchHint="Search by name, phone or purpose"
        sort={(a, b) => (parseDate(dateOf(a))?.getTime() || Infinity) - (parseDate(dateOf(b))?.getTime() || Infinity)}
        renderRow={(r) => (
          <Row
            lead={<DateLeaf value={dateOf(r)} muted={r.status !== 'Pending'} />}
            title={text(r.name) || 'Guest'}
            lines={[text(r.purpose), [text(r.requestedSchedule?.eventTime) || text(r.preferedTime), text(r.requestedSchedule?.eventLocation)].filter(Boolean).join(', ')]}
            status={r.reschedule ? <Status label="Moved" tone="info" /> : undefined}
            onPress={() => show(r)}
          />
        )}
        empty={{ icon: 'calendar-check-outline', title: 'No meeting requests yet', text: 'When a devotee asks to meet Swami ji, it appears here.' }}
      />
      <Sheet
        visible={open}
        title="Meeting request"
        onClose={() => setOpen(false)}
        dirty={form.dirty}
        busy={!!busy}
        error={problem}
        footer={
          item && mayDecide ? (
            <>
              {item.status !== 'Rejected' ? <Button title="Decline" variant="danger" onPress={decline} loading={busy === 'decline'} disabled={!!busy && busy !== 'decline'} grow={item.status === 'Pending'} /> : null}
              <Button title={item.status === 'Approved' ? 'Send new details' : 'Approve'} icon="check" onPress={approve} loading={busy === 'approve'} disabled={(!!busy && busy !== 'approve') || (item.status === 'Approved' && !detailsChanged)} grow />
            </>
          ) : undefined
        }
      >
        {item ? (
          <>
            <PersonHeader name={text(item.name) || 'Guest'} line={`Asked ${relativeDayInline(item.createdAt) || 'recently'}`} phone={item.phone} email={item.email} status={<Status {...STATE[item.status]} />} />
            <Facts
              items={[
                { label: 'Purpose', value: text(item.purpose) },
                { label: 'Date', value: formatDayDate(dateOf(item)) },
                { label: 'Preferred time', value: text(item.preferedTime) },
                { label: 'Ashram', value: text(item.requestedSchedule?.baseLocation) },
                { label: 'Language', value: text(item.language) },
                { label: 'What they wrote', value: text(item.additionalInfo), long: true },
              ]}
            />
            <Group title="Meeting details" text="These go to the devotee when you approve.">
              <TextField label="Time" value={time} onChange={(v) => form.set('time', v)} placeholder="11:00 AM" locked={!mayDecide} />
              <TextField label="Place" value={place} onChange={(v) => form.set('place', v)} placeholder="Haridwar Ashram" locked={!mayDecide} />
            </Group>
            <Group title="For the team">
              <TextField label="Team note" value={notes} onChange={(v) => form.set('notes', v)} multiline hint="Only the team can read this." locked={!mayDecide} />
              {mayDecide && noteChanged ? <Button title="Save the note only" variant="secondary" loading={busy === 'note'} onPress={() => send('note', { assignedTo: owner, internalNotes: notes }, 'Note saved')} /> : null}
            </Group>
            {mayDecide ? (
              <Group title="Offer another date">
                <DateField label="New date" value={newDate} onChange={(v) => form.set('newDate', v)} min={new Date()} clearable />
                {newDate && newDate !== toYmd(dateOf(item)) ? <Button title={`Move to ${formatDate(newDate)}`} icon="calendar-arrow-right" variant="secondary" loading={busy === 'move'} onPress={move} /> : null}
              </Group>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </>
  );
}

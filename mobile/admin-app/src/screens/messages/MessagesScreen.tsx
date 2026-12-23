import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ChoiceField, confirm, Facts, Group, Initials, ListView, PersonHeader, Row, Sheet, Status, surface, TextField, toast, useForm, useList } from '../../components/ui';
import { useInbox } from '../../context/InboxContext';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import { colors, spacing, Tone, typography } from '../../theme';
import { ContactMessage } from '../../types';
import { errorText, formatDateTime, parseDate, relativeDay } from '../../utils/format';

type State = NonNullable<ContactMessage['status']>;

const STATE: Record<State, { label: string; tone: Tone }> = {
  new: { label: 'New', tone: 'brand' },
  in_review: { label: 'In progress', tone: 'warning' },
  responded: { label: 'Answered', tone: 'success' },
  archived: { label: 'Archived', tone: 'neutral' },
};

const stateOf = (message: ContactMessage): State => message.status || 'new';

/** Prayers and messages devotees wrote to the ashram. */
export function MessagesScreen() {
  const { can, canAny } = usePermissions();
  const { refresh: refreshInbox } = useInbox();
  const list = useList<ContactMessage>('/connect', 'prayers and messages');
  const [item, setItem] = useState<ContactMessage | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const form = useForm({ status: 'new' as State, reply: '', notes: '', owner: '' });
  const mayAnswer = canAny('messages', ['edit', 'approve']);

  const load = (next: ContactMessage) => {
    setItem(next);
    form.start({ status: stateOf(next), reply: next.responseText || '', notes: next.internalNotes || '', owner: next.assignedToName || '' });
  };
  const show = (next: ContactMessage) => {
    load(next);
    setProblem(null);
    setOpen(true);
  };

  const { status, reply, notes, owner } = form.values;

  const save = async (sending: boolean) => {
    if (!item) return;
    setBusy(sending ? 'send' : 'save');
    setProblem(null);
    try {
      const { data } = await api.put(`/connect/${item._id}`, {
        status: sending ? 'responded' : status,
        internalNotes: notes,
        responseText: reply,
        assignedToName: owner,
        sendResponse: sending,
      });
      list.reload();
      refreshInbox();
      if (sending && !data?._emailSent) {
        load({ ...item, ...data });
        setProblem(`Your reply was saved, but the email did not go out. ${data?._emailError || 'Try again, or call them instead.'}`);
        return;
      }
      setOpen(false);
      toast(sending ? `Reply sent to ${item.fullName}` : 'Saved');
    } catch (error) {
      setProblem(errorText(error, 'Nothing was saved or sent. Check your connection and try again.'));
    } finally {
      setBusy(null);
    }
  };

  const send = async () => {
    if (!item) return;
    const yes = await confirm({
      title: `Send this reply to ${item.fullName}?`,
      message: `It goes to ${item.email} straight away and cannot be taken back.`,
      confirmLabel: 'Send reply',
      cancelLabel: 'Keep editing',
    });
    if (yes) save(true);
  };

  const archive = async () => {
    if (!item) return;
    const yes = await confirm({ title: `Archive ${item.fullName}’s message?`, message: 'It leaves this list. They are not told.', confirmLabel: 'Archive', destructive: true });
    if (!yes) return;
    setBusy('archive');
    try {
      await api.delete(`/connect/${item._id}`);
      setOpen(false);
      toast('Message archived');
      list.reload();
      refreshInbox();
    } catch (error) {
      setProblem(errorText(error, 'The message was not archived. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const teamChanged = !!item && (status !== stateOf(item) || notes !== (item.internalNotes || '') || owner !== (item.assignedToName || ''));
  const replyChanged = !!item && reply.trim() !== (item.responseText || '').trim();

  return (
    <>
      <ListView
        list={list}
        what="prayers and messages"
        filters={[
          { id: 'new', label: 'New', test: (m) => stateOf(m) === 'new' },
          { id: 'in_review', label: 'In progress', test: (m) => stateOf(m) === 'in_review' },
          { id: 'responded', label: 'Answered', test: (m) => stateOf(m) === 'responded' },
          { id: 'all', label: 'All', test: () => true },
        ]}
        searchOf={(m) => `${m.fullName} ${m.subject || ''} ${m.message} ${m.email} ${m.phone || ''}`}
        searchHint="Search by name or words"
        sort={(a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0)}
        renderRow={(m) => (
          <Row
            lead={<Initials name={m.fullName} />}
            unread={stateOf(m) === 'new'}
            title={m.fullName}
            lines={[m.subject || 'Message', m.message]}
            status={
              <>
                {stateOf(m) === 'new' ? null : <Status {...STATE[stateOf(m)]} />}
                <Text style={styles.when}>{relativeDay(m.createdAt)}</Text>
              </>
            }
            onPress={() => show(m)}
          />
        )}
        empty={{ icon: 'hands-pray', title: 'No prayers or messages yet', text: 'What devotees write from the app and website appears here.' }}
      />
      <Sheet
        visible={open}
        title={item?.subject || 'Message'}
        onClose={() => setOpen(false)}
        dirty={form.dirty}
        busy={!!busy}
        error={problem}
        footer={
          mayAnswer ? (
            <>
              {teamChanged || (replyChanged && !!reply.trim()) ? <Button title={teamChanged ? 'Save' : 'Save draft'} variant="secondary" onPress={() => save(false)} loading={busy === 'save'} disabled={!!busy && busy !== 'save'} /> : null}
              <Button title="Send reply" icon="send" onPress={send} loading={busy === 'send'} disabled={!reply.trim() || (!!busy && busy !== 'send')} grow />
            </>
          ) : undefined
        }
      >
        {item ? (
          <>
            <PersonHeader name={item.fullName} line={formatDateTime(item.createdAt)} phone={item.phone} email={item.email} status={<Status {...STATE[stateOf(item)]} />} />
            <View style={[surface.card, styles.message]}>
              <Text style={styles.messageText} selectable>
                {item.message}
              </Text>
            </View>
            <TextField
              label="Your reply"
              value={reply}
              onChange={(v) => form.set('reply', v)}
              multiline
              placeholder="Hari Om,"
              hint={item.respondedAt ? `Last answered ${formatDateTime(item.respondedAt)}.` : `Sent by email to ${item.email}.`}
              locked={!mayAnswer}
            />
            <Group title="For the team" text="The devotee does not see any of this.">
              <ChoiceField label="Progress" value={status} onChange={(v) => form.set('status', v)} options={(['new', 'in_review', 'responded'] as State[]).map((id) => ({ id, label: STATE[id].label }))} locked={!mayAnswer} />
              <TextField label="Looked after by" value={owner} onChange={(v) => form.set('owner', v)} locked={!mayAnswer} />
              <TextField label="Team note" value={notes} onChange={(v) => form.set('notes', v)} multiline locked={!mayAnswer} />
            </Group>
            <Facts items={[{ label: 'Email', value: item.email }, { label: 'Phone', value: item.phone }]} />
            {can('messages', 'delete') ? <Button title="Archive this message" icon="archive-outline" variant="quiet" onPress={archive} loading={busy === 'archive'} /> : null}
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  message: { padding: spacing.md },
  messageText: { ...typography.body, color: colors.text.primary, lineHeight: 26 },
  when: { ...typography.micro, color: colors.text.secondary, paddingVertical: 4 },
});

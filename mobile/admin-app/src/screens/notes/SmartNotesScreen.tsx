import React, { useState } from 'react';
import { Button, ChoiceField, CollectionScreen, Group, Initials, PersonPicker, Status, SwitchField, TextField, toast, usePeople } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import type { Tone } from '../../theme';
import { SmartNote } from '../../types';
import { isAssignedToAdmin } from '../../utils/assignedToMe';
import { errorText, parseDate, relativeDay, tooLong } from '../../utils/format';
import { PRIORITIES } from '../seva/SevaBoardScreen';

type State = NonNullable<SmartNote['assignmentStatus']>;

const STATE: Record<State, { label: string; tone: Tone }> = {
  unassigned: { label: 'Nobody yet', tone: 'warning' },
  assigned: { label: 'Not seen yet', tone: 'neutral' },
  auto_assigned: { label: 'Not seen yet', tone: 'neutral' },
  acknowledged: { label: 'Seen', tone: 'info' },
  completed: { label: 'Done', tone: 'success' },
};

const stateOf = (note: SmartNote): State => note.assignmentStatus || 'unassigned';
const isDone = (note: SmartNote) => stateOf(note) === 'completed';

interface NoteForm {
  title: string;
  body: string;
  tags: string;
  city: string;
  priority: 'low' | 'medium' | 'high';
  createTask: boolean;
  assigneeId: string;
  assigneeName: string;
}

export function SmartNotesScreen() {
  const { admin } = useAuth();
  const { can } = usePermissions();
  const people = usePeople();
  const [moving, setMoving] = useState<State | null>(null);
  const mayMove = can('smartNotes', 'edit');

  const move = async (note: SmartNote, assignmentStatus: State, after: { close: () => void; reload: () => Promise<void> }) => {
    setMoving(assignmentStatus);
    try {
      await api.put(`/smart-notes/${note._id}`, { assignmentStatus });
      after.close();
      toast(`Marked as ${STATE[assignmentStatus].label.toLowerCase()}`);
      after.reload();
    } catch (error) {
      toast(errorText(error, 'That was not saved. Try again.'), 'bad');
    } finally {
      setMoving(null);
    }
  };

  return (
    <CollectionScreen<SmartNote, NoteForm>
      module="smartNotes"
      endpoint="/smart-notes"
      one="note"
      many="notes"
      icon="note-text-outline"
      emptyText="Write something for the team. You can hand it to one person."
      nameOf={(note) => note.title}
      searchOf={(note) => `${note.title} ${note.body} ${note.assignedToName || ''} ${(note.tags || []).join(' ')} ${note.city || ''}`}
      searchHint="Search notes, people or tags"
      filters={[
        { id: 'open', label: 'Open', test: (note) => !isDone(note) },
        { id: 'mine', label: 'Mine', test: (note) => isAssignedToAdmin(note, admin) && !isDone(note) },
        { id: 'done', label: 'Done', test: isDone },
      ]}
      sort={(a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0)}
      rowOf={(note) => ({
        title: note.title,
        lead: note.assignedToName ? <Initials name={note.assignedToName} /> : undefined,
        lines: [[note.assignedToName, relativeDay(note.createdAt)].filter(Boolean).join(' · '), note.body],
        status: (
          <>
            <Status {...STATE[stateOf(note)]} />
            {note.priority === 'high' && !isDone(note) ? <Status label="Urgent" tone="brand" icon="flag" /> : null}
            {note.linkedSevaTaskId ? <Status label="Has a seva task" tone="neutral" /> : null}
          </>
        ),
      })}
      blank={() => ({ title: '', body: '', tags: '', city: '', priority: 'medium', createTask: true, assigneeId: '', assigneeName: '' })}
      toForm={(note) => ({
        title: note.title || '',
        body: note.body || '',
        tags: (note.tags || []).join(', '),
        city: note.city || '',
        priority: note.priority || 'medium',
        createTask: note.createTask ?? true,
        assigneeId: note.assignedToId || '',
        assigneeName: note.assignedToName || '',
      })}
      rules={(form) => ({ title: !form.title.trim() ? 'Give the note a title.' : tooLong(form.title, 140), body: !form.body.trim() ? 'Write the note.' : tooLong(form.body, 5000) })}
      toBody={(form) => ({
        title: form.title.trim(),
        body: form.body.trim(),
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        city: form.city.trim(),
        priority: form.priority,
        createTask: form.createTask,
        assignedToId: form.assigneeId,
        assignedToName: form.assigneeName,
        createdById: admin?._id,
        createdByName: admin?.name || admin?.username,
      })}
      note="Only the team can read notes."
      createLabel="Save note"
      createdText="Note saved"
      deleteText="It is removed for everyone on the team."
      fields={(form, note, locked, after) => (
        <>
          {note && mayMove && !isDone(note) ? (
            <Group title={`Now: ${STATE[stateOf(note)].label}`}>
              <Button title="Mark as done" icon="check" onPress={() => move(note, 'completed', after)} loading={moving === 'completed'} disabled={form.dirty || !!moving} />
              {stateOf(note) !== 'acknowledged' ? <Button title="I have seen it" variant="secondary" onPress={() => move(note, 'acknowledged', after)} loading={moving === 'acknowledged'} disabled={form.dirty || !!moving} /> : null}
            </Group>
          ) : null}
          <Group title={note ? 'Note' : undefined}>
            <TextField label="Title" required value={form.values.title} onChange={(v) => form.set('title', v)} error={form.errors.title} locked={locked} />
            <TextField label="Note" required multiline value={form.values.body} onChange={(v) => form.set('body', v)} error={form.errors.body} locked={locked} />
            <PersonPicker
              label="Who is it for"
              people={people}
              id={form.values.assigneeId}
              name={form.values.assigneeName}
              nobody="Find the name in the note"
              hint={form.values.assigneeName ? undefined : 'If the note mentions a team member, it goes to them.'}
              onPick={(person) => {
                form.set('assigneeId', person?.id || '');
                form.set('assigneeName', person?.name || '');
              }}
              locked={locked}
            />
            <ChoiceField label="How soon" value={form.values.priority} onChange={(v) => form.set('priority', v)} options={PRIORITIES} locked={locked} />
            <SwitchField label="Also make a seva task" text="Adds it to the seva tasks, so progress can be followed." value={form.values.createTask} onChange={(v) => form.set('createTask', v)} locked={locked} />
            <TextField label="City" value={form.values.city} onChange={(v) => form.set('city', v)} locked={locked} />
            <TextField label="Tags" value={form.values.tags} onChange={(v) => form.set('tags', v)} hint="Separate them with commas." locked={locked} />
          </Group>
        </>
      )}
    />
  );
}

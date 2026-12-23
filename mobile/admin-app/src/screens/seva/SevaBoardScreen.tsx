import React, { useState } from 'react';
import { Button, ChoiceField, CollectionScreen, DateField, Group, Initials, PersonPicker, Status, TextField, toast, usePeople } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import type { Tone } from '../../theme';
import { SevaTask } from '../../types';
import { isAssignedToAdmin } from '../../utils/assignedToMe';
import { daysFromToday, errorText, parseDate, plural, relativeDayInline, tooLong, toYmd } from '../../utils/format';

type State = SevaTask['status'];

const STATE: Record<State, { label: string; tone: Tone }> = {
  open: { label: 'Nobody yet', tone: 'warning' },
  assigned: { label: 'Not started', tone: 'neutral' },
  in_progress: { label: 'In progress', tone: 'info' },
  blocked: { label: 'Stuck', tone: 'error' },
  completed: { label: 'Done', tone: 'success' },
};

const TYPES: { id: SevaTask['sevaType']; label: string }[] = [
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'reception', label: 'Reception' },
  { id: 'social_media', label: 'Social media' },
  { id: 'event_support', label: 'Event support' },
  { id: 'travel', label: 'Travel' },
  { id: 'other', label: 'Other' },
];

export const PRIORITIES: { id: 'low' | 'medium' | 'high'; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Normal' },
  { id: 'high', label: 'Urgent' },
];

interface TaskForm {
  title: string;
  description: string;
  sevaType: SevaTask['sevaType'];
  city: string;
  dueDate: string;
  shift: string;
  priority: SevaTask['priority'];
  assignedToType: NonNullable<SevaTask['assignedToType']>;
  assignedToId: string;
  assignedToName: string;
}

const isDone = (task: SevaTask) => task.status === 'completed';
const isLate = (task: SevaTask) => !isDone(task) && (daysFromToday(task.dueDate) ?? 0) < 0;

export function SevaBoardScreen() {
  const { admin } = useAuth();
  const { canAny } = usePermissions();
  const people = usePeople(true);
  const [moving, setMoving] = useState<State | null>(null);
  const mayMove = canAny('sevaBoard', ['edit', 'approve']);

  const move = async (task: SevaTask, status: State, after: { close: () => void; reload: () => Promise<void> }) => {
    setMoving(status);
    try {
      await api.put(`/seva-tasks/${task._id}`, { status });
      after.close();
      toast(`Marked as ${STATE[status].label.toLowerCase()}`);
      after.reload();
    } catch (error) {
      toast(errorText(error, 'That was not saved. Try again.'), 'bad');
    } finally {
      setMoving(null);
    }
  };

  return (
    <CollectionScreen<SevaTask, TaskForm>
      module="sevaBoard"
      endpoint="/seva-tasks"
      one="task"
      many="seva tasks"
      icon="clipboard-check-outline"
      addLabel="New task"
      nameOf={(task) => task.title}
      searchOf={(task) => `${task.title} ${task.description || ''} ${task.assignedToName || ''} ${task.city || ''}`}
      searchHint="Search by task, person or city"
      filters={[
        { id: 'active', label: 'To do', test: (task) => !isDone(task) },
        { id: 'mine', label: 'Mine', test: (task) => isAssignedToAdmin(task, admin) && !isDone(task) },
        { id: 'blocked', label: 'Stuck', test: (task) => task.status === 'blocked' },
        { id: 'done', label: 'Done', test: isDone },
      ]}
      sort={(a, b) => (parseDate(a.dueDate)?.getTime() || Infinity) - (parseDate(b.dueDate)?.getTime() || Infinity) || 0}
      rowOf={(task) => ({
        title: task.title,
        lead: <Initials name={task.assignedToName} />,
        lines: [
          task.assignedToName || 'Nobody assigned',
          [task.dueDate && !isLate(task) ? `Due ${relativeDayInline(task.dueDate)}` : '', task.shift, task.city].filter(Boolean).join(' · '),
        ],
        status: (
          <>
            {task.status === 'open' ? null : <Status {...STATE[task.status]} />}
            {isLate(task) ? <Status label={`${plural(-(daysFromToday(task.dueDate) || 0), 'day')} late`} tone="error" /> : null}
            {task.priority === 'high' && !isDone(task) ? <Status label="Urgent" tone="brand" icon="flag" /> : null}
          </>
        ),
      })}
      blank={() => ({ title: '', description: '', sevaType: 'other', city: '', dueDate: '', shift: '', priority: 'medium', assignedToType: 'team', assignedToId: '', assignedToName: '' })}
      toForm={(task) => ({
        title: task.title,
        description: task.description || '',
        sevaType: task.sevaType || 'other',
        city: task.city || '',
        dueDate: toYmd(task.dueDate),
        shift: task.shift || '',
        priority: task.priority || 'medium',
        assignedToType: task.assignedToType || 'team',
        assignedToId: task.assignedToId || '',
        assignedToName: task.assignedToName || '',
      })}
      rules={(form) => ({ title: !form.title.trim() ? 'Say what needs doing.' : tooLong(form.title, 140) })}
      toBody={(form, task) => {
        const due = parseDate(form.dueDate);
        due?.setHours(12, 0, 0, 0);
        return {
          ...form,
          title: form.title.trim(),
          description: form.description.trim(),
          dueDate: task && toYmd(task.dueDate) === form.dueDate ? task.dueDate : due?.toISOString() || null,
          status: task ? task.status : form.assignedToId ? 'assigned' : 'open',
          createdById: admin?._id,
          createdByName: admin?.name || admin?.username,
        };
      }}
      createLabel="Add task"
      createdText="Task added"
      deleteText="It is removed for everyone on the team."
      fields={(form, task, locked, after) => (
        <>
          {task && mayMove ? (
            <Group title={`Now: ${STATE[task.status].label}`}>
              {task.status !== 'completed' ? <Button title="Mark as done" icon="check" onPress={() => move(task, 'completed', after)} loading={moving === 'completed'} disabled={form.dirty || !!moving} /> : null}
              {task.status === 'open' || task.status === 'assigned' ? <Button title="Start" icon="play" variant="secondary" onPress={() => move(task, 'in_progress', after)} loading={moving === 'in_progress'} disabled={form.dirty || !!moving} /> : null}
              {task.status === 'in_progress' ? <Button title="It is stuck" variant="secondary" onPress={() => move(task, 'blocked', after)} loading={moving === 'blocked'} disabled={form.dirty || !!moving} /> : null}
              {task.status === 'blocked' || task.status === 'completed' ? (
                <Button title={task.status === 'blocked' ? 'Carry on' : 'Open it again'} variant="secondary" onPress={() => move(task, task.status === 'blocked' ? 'in_progress' : task.assignedToId ? 'assigned' : 'open', after)} loading={!!moving && moving !== 'completed'} disabled={form.dirty || !!moving} />
              ) : null}
            </Group>
          ) : null}
          <Group title={task ? 'Details' : undefined}>
            <TextField label="What needs doing" required value={form.values.title} onChange={(v) => form.set('title', v)} error={form.errors.title} locked={locked} />
            <TextField label="Details" multiline value={form.values.description} onChange={(v) => form.set('description', v)} locked={locked} />
            <PersonPicker
              label="Who will do it"
              people={people}
              id={form.values.assignedToId}
              name={form.values.assignedToName}
              nobody="Nobody yet"
              onPick={(person) => {
                form.set('assignedToId', person?.id || '');
                form.set('assignedToName', person?.name || '');
                form.set('assignedToType', person?.kind || 'team');
              }}
              locked={locked}
            />
            <DateField label="Due" value={form.values.dueDate} onChange={(v) => form.set('dueDate', v)} clearable locked={locked} />
            <TextField label="Shift" value={form.values.shift} onChange={(v) => form.set('shift', v)} placeholder="Morning" locked={locked} />
            <TextField label="City" value={form.values.city} onChange={(v) => form.set('city', v)} locked={locked} />
            <ChoiceField label="Kind of seva" value={form.values.sevaType} onChange={(v) => form.set('sevaType', v)} options={TYPES} locked={locked} />
            <ChoiceField label="How soon" value={form.values.priority} onChange={(v) => form.set('priority', v)} options={PRIORITIES} locked={locked} />
          </Group>
        </>
      )}
    />
  );
}

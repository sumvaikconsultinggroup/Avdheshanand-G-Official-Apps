import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Button,
  ChoiceField,
  CollectionScreen,
  confirm,
  DateField,
  DateLeaf,
  emptyLanguages,
  filledLanguages,
  FormApi,
  Group,
  IconButton,
  LanguageFields,
  mainText,
  Status,
  surface,
  SwitchField,
  TextField,
  toast,
  toLanguages,
} from '../../components/ui';
import api from '../../services/api';
import { colors, spacing, typography } from '../../theme';
import { LocalizedText, Schedule } from '../../types';
import { daysFromToday, errorText, formatDate, parseDate, toYmd } from '../../utils/format';

type Base = NonNullable<Schedule['baseLocation']>;

interface Slot {
  start: string;
  end: string;
  period: string;
  capacity: string;
  /** What the server sent, kept so an untouched slot goes back exactly as it came. */
  original?: Schedule['timeSlots'][number];
}

interface ScheduleForm {
  slots: Slot[];
  locations: string;
  baseLocation: Base | '';
  appointment: boolean;
  maxPeople: string;
  publicTitle: LocalizedText;
  publicLocation: LocalizedText;
  publicNotes: LocalizedText;
  changeNote: string;
  isLastMinuteUpdate: boolean;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// The server keeps schedule days as midnight UTC, so the day is read and written that way.
const dayOf = (value?: string) => (value ? parseDate(value)?.toISOString().slice(0, 10) || '' : '');
const isoOf = (day: string) => new Date(day).toISOString();

const slotsOf = (schedule: Schedule): Slot[] =>
  (schedule.timeSlots || []).map((slot) => ({
    start: dayOf(slot.startDate),
    end: dayOf(slot.endDate) === dayOf(slot.startDate) ? '' : dayOf(slot.endDate),
    period: slot.period || '',
    capacity: slot.slotCapacity != null ? String(slot.slotCapacity) : '',
    original: slot,
  }));

const newSlot = (): Slot => ({ start: '', end: '', period: '', capacity: '' });
const plain = (slots: Slot[]) => JSON.stringify(slots.map(({ start, end, period, capacity }) => [start, end, period, capacity]));
const firstDay = (s: Schedule) => (s.timeSlots || []).map((slot) => slot.startDate).filter(Boolean).sort()[0] || s.earliestStartDate;
const lastDay = (s: Schedule) => (s.timeSlots || []).map((slot) => slot.endDate || slot.startDate).filter(Boolean).sort().pop() || s.latestEndDate;
const isOver = (s: Schedule) => (daysFromToday(lastDay(s)) ?? 0) < 0;
const slotsChanged = (form: ScheduleForm, item: Schedule) => plain(form.slots) !== plain(slotsOf(item));

/** Saving any of these makes the server message everyone whose meeting is approved. */
const tellsPeople = (form: ScheduleForm, item: Schedule) =>
  slotsChanged(form, item) ||
  form.isLastMinuteUpdate ||
  (!!form.changeNote.trim() && form.changeNote.trim() !== (item.changeNote || '')) ||
  form.locations.trim() !== item.locations ||
  form.baseLocation !== (item.baseLocation || 'Other');

function rangeText(schedule: Schedule) {
  const [from, to] = [formatDate(firstDay(schedule)), formatDate(lastDay(schedule))];
  return from === to || !to ? from : `${from} to ${to}`;
}

export function ScheduleScreen() {
  const importPoster = async () => {
    const yes = await confirm({ title: 'Load dates from the latest poster?', message: 'The dates appear in the app and on the website straight away.', confirmLabel: 'Load dates' });
    if (!yes) return;
    try {
      await api.post('/schedule/import-latest');
      toast('Dates loaded from the poster');
    } catch (error) {
      toast(errorText(error, 'The poster dates could not be loaded.'), 'bad');
    }
  };

  return (
    <CollectionScreen<Schedule, ScheduleForm>
      module="schedule"
      endpoint="/schedule"
      one="schedule"
      many="schedules"
      icon="calendar-clock-outline"
      addLabel="New dates"
      emptyAction={{ title: 'Load from the latest poster', run: importPoster }}
      nameOf={(s) => mainText(s.publicTitle || {}) || s.locations}
      searchOf={(s) => `${s.locations} ${s.baseLocation || ''} ${s.month} ${Object.values(s.publicTitle || {}).join(' ')}`}
      searchHint="Search by place or month"
      filters={[
        { id: 'coming', label: 'Current and coming', test: (s) => !isOver(s) },
        { id: 'past', label: 'Past', test: isOver },
      ]}
      sort={(a, b) => (isOver(a) ? -1 : 1) * ((parseDate(firstDay(a))?.getTime() || 0) - (parseDate(firstDay(b))?.getTime() || 0))}
      rowOf={(s) => ({
        title: mainText(s.publicTitle || {}) || s.locations,
        lead: <DateLeaf value={firstDay(s)} muted={isOver(s)} />,
        lines: [mainText(s.publicTitle || {}) ? s.locations : undefined, rangeText(s)],
        status:
          s.appointment || s.isLastMinuteUpdate ? (
            <>
              {s.appointment ? <Status label={s.totalCapacity ? `${s.currentAppointments ?? 0} of ${s.totalCapacity} meetings booked` : 'Meetings open'} tone="success" /> : null}
              {s.isLastMinuteUpdate ? <Status label="Last-minute change" tone="warning" /> : null}
            </>
          ) : undefined,
      })}
      blank={() => ({
        slots: [newSlot()],
        locations: '',
        baseLocation: '',
        appointment: false,
        maxPeople: '',
        publicTitle: emptyLanguages(),
        publicLocation: emptyLanguages(),
        publicNotes: emptyLanguages(),
        changeNote: '',
        isLastMinuteUpdate: false,
      })}
      toForm={(s) => ({
        slots: s.timeSlots?.length ? slotsOf(s) : [newSlot()],
        locations: s.locations || '',
        baseLocation: s.baseLocation || 'Other',
        appointment: s.appointment ?? false,
        maxPeople: s.maxPeople != null ? String(s.maxPeople) : '',
        publicTitle: toLanguages(s.publicTitle),
        publicLocation: toLanguages(s.publicLocation),
        publicNotes: toLanguages(s.publicNotes),
        changeNote: s.changeNote || '',
        isLastMinuteUpdate: Boolean(s.isLastMinuteUpdate),
      })}
      rules={(form) => ({
        slots:
          (form.slots.some((slot) => !slot.start) && 'Choose a first day for each set of dates.') ||
          (form.slots.some((slot) => slot.end && slot.end < slot.start) && 'The last day cannot be before the first day.') ||
          (form.slots.some((slot) => slot.capacity && !(Number(slot.capacity) >= 1 && Number(slot.capacity) <= 1000)) && 'Places must be a number from 1 to 1000.'),
        locations: !form.locations.trim() && 'Say where Swami ji will be.',
        baseLocation: !form.baseLocation && 'Choose the ashram.',
        maxPeople: !!form.maxPeople && !(Number(form.maxPeople) >= 1 && Number(form.maxPeople) <= 1000) && 'Use a number from 1 to 1000.',
      })}
      toBody={(form, item) => {
        const first = [...form.slots].map((slot) => slot.start).sort()[0];
        const body = {
          month: item && !slotsChanged(form, item) ? item.month : MONTHS[Number(first.slice(5, 7)) - 1],
          locations: form.locations.trim(),
          baseLocation: form.baseLocation,
          appointment: form.appointment,
          maxPeople: form.maxPeople ? Number(form.maxPeople) : undefined,
          publicTitle: filledLanguages(form.publicTitle),
          publicLocation: filledLanguages(form.publicLocation),
          publicNotes: filledLanguages(form.publicNotes),
          changeNote: form.changeNote.trim() || (item?.changeNote ? '' : undefined),
          isLastMinuteUpdate: form.isLastMinuteUpdate,
        };
        // Resending unchanged dates would make the server message everyone with an approved meeting.
        if (item && !slotsChanged(form, item)) return body;
        return {
          ...body,
          timeSlots: form.slots.map((slot) => {
            const o = slot.original;
            return {
              period: slot.period.trim() || undefined,
              startDate: o && dayOf(o.startDate) === slot.start ? o.startDate : isoOf(slot.start),
              // The server wants the end left out for a single day.
              ...(slot.end && slot.end !== slot.start ? { endDate: o && dayOf(o.endDate) === slot.end ? o.endDate : isoOf(slot.end) } : {}),
              slotCapacity: slot.capacity ? Number(slot.capacity) : undefined,
            };
          }),
        };
      }}
      beforeSave={async (form, item) =>
        !item || !tellsPeople(form, item)
          ? true
          : confirm({
              title: 'Save and tell people?',
              message: 'Everyone with an approved meeting on this schedule will be messaged about the change straight away.',
              confirmLabel: 'Save and tell them',
              cancelLabel: 'Keep editing',
            })
      }
      note="Appears in the app and on the website as soon as you save."
      createLabel="Publish dates"
      createdText="Dates published"
      deleteText="The dates disappear from the app and website straight away. People with approved meetings are not told, so please contact them."
      fields={(form, item, locked) => (
        <>
          <Dates form={form} item={item} locked={locked} />
          <Group title="Place">
            <TextField label="Place" required value={form.values.locations} onChange={(v) => form.set('locations', v)} error={form.errors.locations} placeholder="Haridwar" locked={locked} />
            <ChoiceField<Base>
              label="Which ashram"
              required
              error={form.errors.baseLocation}
              value={form.values.baseLocation}
              onChange={(v) => form.set('baseLocation', v)}
              options={[
                { id: 'Haridwar Ashram', label: 'Haridwar' },
                { id: 'Delhi Ashram', label: 'Delhi' },
                { id: 'Other', label: 'Somewhere else' },
              ]}
              locked={locked}
            />
          </Group>
          <Group title="Meetings">
            <SwitchField label="Take meeting requests" text={form.values.appointment ? 'Devotees can ask to meet Swami ji on these dates.' : 'The dates are shown, but nobody can ask for a meeting.'} value={form.values.appointment} onChange={(v) => form.set('appointment', v)} locked={locked} />
            {form.values.appointment ? <TextField label="Most meetings in one day" value={form.values.maxPeople} onChange={(v) => form.set('maxPeople', v)} error={form.errors.maxPeople} keyboardType="number-pad" locked={locked} /> : null}
          </Group>
          {item ? (
            <Group title="If something changed">
              <TextField label="What changed" value={form.values.changeNote} onChange={(v) => form.set('changeNote', v)} multiline hint="Shown to devotees next to the dates." locked={locked} />
              <SwitchField label="Mark as a last-minute change" text="Every save while this is on messages people with approved meetings." value={form.values.isLastMinuteUpdate} onChange={(v) => form.set('isLastMinuteUpdate', v)} locked={locked} />
            </Group>
          ) : null}
          <Group title="What devotees read" text="Optional. Without a title, the place is shown." />
          <LanguageFields
            form={form}
            locked={locked}
            inputs={[
              { key: 'publicTitle', label: 'Title' },
              { key: 'publicLocation', label: 'Place name' },
              { key: 'publicNotes', label: 'Notes', multiline: true },
            ]}
          />
        </>
      )}
    />
  );
}

function Dates({ form, item, locked }: { form: FormApi<ScheduleForm>; item: Schedule | null; locked: boolean }) {
  const { slots } = form.values;
  const change = (index: number, patch: Partial<Slot>) => form.set('slots', slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)));
  const error = form.errors.slots;
  return (
    <Group title="Dates">
      {slots.map((slot, index) => {
        const booked = slot.original ? item?.slotStats?.find((stat) => dayOf(stat.startDate) === dayOf(slot.original?.startDate) && stat.period === slot.original?.period)?.bookedCount : undefined;
        return (
          <View key={index} style={slots.length > 1 ? [surface.card, styles.slot] : styles.single}>
            {slots.length > 1 ? (
              <View style={styles.slotHead}>
                <Text style={styles.slotTitle}>Dates {index + 1}</Text>
                {locked ? null : <IconButton icon="trash-can-outline" label={`Remove dates ${index + 1}`} color={colors.status.error} onPress={() => form.set('slots', slots.filter((_, i) => i !== index))} />}
              </View>
            ) : null}
            <DateField label="First day" required value={slot.start} onChange={(v) => change(index, { start: v })} error={error && !slot.start && 'Choose the first day.'} locked={locked} />
            <DateField label="Last day" value={slot.end} onChange={(v) => change(index, { end: v })} error={error && !!slot.end && slot.end < slot.start && 'This is before the first day.'} hint="Leave empty if it is a single day." clearable locked={locked} />
            <TextField label="Time of day" value={slot.period} onChange={(v) => change(index, { period: v })} placeholder="Morning" locked={locked} />
            <TextField
              label="Places for meetings"
              value={slot.capacity}
              onChange={(v) => change(index, { capacity: v })}
              error={error && !!slot.capacity && !(Number(slot.capacity) >= 1 && Number(slot.capacity) <= 1000) && 'Use a number from 1 to 1000.'}
              hint={booked ? `${booked} already booked.` : undefined}
              keyboardType="number-pad"
              locked={locked}
            />
          </View>
        );
      })}
      {locked ? null : <Button title="Add more dates" icon="plus" variant="secondary" onPress={() => form.set('slots', [...slots, newSlot()])} />}
    </Group>
  );
}

const styles = StyleSheet.create({
  slot: { padding: spacing.md, gap: spacing.md },
  single: { gap: spacing.md },
  slotHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -spacing.sm, marginTop: -spacing.sm },
  slotTitle: { ...typography.titleSm, color: colors.text.primary },
});

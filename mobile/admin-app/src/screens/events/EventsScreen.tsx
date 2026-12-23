import React from 'react';
import { CollectionScreen, DateField, DateLeaf, Group, ImageField, photoPart, Status, TextField } from '../../components/ui';
import { Event } from '../../types';
import { daysFromToday, plural, relativeDay, toYmd, tooLong } from '../../utils/format';

interface EventForm {
  eventName: string;
  eventDate: string;
  eventLocation: string;
  description: string;
  photo: string | null;
}

const isUpcoming = (event: Event) => (daysFromToday(event.eventDate) ?? -1) >= 0;

/** Soonest first, then the most recent past ones. */
const bySoonest = (a: Event, b: Event) => {
  const [x, y] = [daysFromToday(a.eventDate) ?? -9999, daysFromToday(b.eventDate) ?? -9999];
  if (x >= 0 !== y >= 0) return x >= 0 ? -1 : 1;
  return x >= 0 ? x - y : y - x;
};

export function EventsScreen() {
  return (
    <CollectionScreen<Event, EventForm>
      title="Events"
      module="events"
      endpoint="/events"
      pick={(data) => data?.events || data}
      one="event"
      many="events"
      icon="calendar-star"
      nameOf={(event) => event.eventName}
      searchOf={(event) => `${event.eventName} ${event.eventLocation} ${event.description || ''}`}
      searchHint="Search by name or place"
      filters={[
        { id: 'upcoming', label: 'Upcoming', test: isUpcoming },
        { id: 'past', label: 'Past', test: (event) => !isUpcoming(event) },
      ]}
      sort={bySoonest}
      rowOf={(event) => {
        const days = daysFromToday(event.eventDate);
        const going = event.registeredUsers?.length || 0;
        return {
          title: event.eventName,
          lines: [event.eventLocation, going ? plural(going, 'person registered', 'people registered') : null],
          lead: <DateLeaf value={event.eventDate} muted={!isUpcoming(event)} />,
          status: days !== null && days >= 0 && days <= 1 ? <Status label={relativeDay(event.eventDate)} tone="brand" /> : undefined,
        };
      }}
      blank={() => ({ eventName: '', eventDate: '', eventLocation: '', description: '', photo: null })}
      toForm={(event) => ({
        eventName: event.eventName || '',
        eventDate: toYmd(event.eventDate),
        eventLocation: event.eventLocation || '',
        description: event.description || '',
        photo: null,
      })}
      rules={(form) => ({
        eventName: !form.eventName.trim() ? 'Give the event a name.' : tooLong(form.eventName, 100),
        eventDate: !form.eventDate && 'Choose the date of the event.',
        eventLocation: !form.eventLocation.trim() ? 'Say where it takes place.' : tooLong(form.eventLocation, 200),
        description: !form.description.trim() ? 'Describe the event in a line or two.' : tooLong(form.description, 500),
      })}
      toBody={(form) => {
        const body = new FormData();
        body.append('eventName', form.eventName);
        body.append('eventDate', form.eventDate);
        body.append('eventLocation', form.eventLocation);
        body.append('description', form.description);
        if (form.photo) body.append('eventImage', photoPart(form.photo, 'event_image.jpg'));
        return body;
      }}
      note="Appears in the app and on the website as soon as you save."
      createdText="Event published"
      deleteText="It will disappear from the app and website straight away, including for people who registered."
      fields={(form, event, locked) => (
        <Group>
          <TextField label="Event name" required value={form.values.eventName} onChange={(v) => form.set('eventName', v)} error={form.errors.eventName} locked={locked} />
          <DateField label="Date" required value={form.values.eventDate} onChange={(v) => form.set('eventDate', v)} error={form.errors.eventDate} locked={locked} />
          <TextField label="Place" required value={form.values.eventLocation} onChange={(v) => form.set('eventLocation', v)} error={form.errors.eventLocation} placeholder="Haridwar Ashram" locked={locked} />
          <TextField label="Description" required multiline value={form.values.description} onChange={(v) => form.set('description', v)} error={form.errors.description} hint="What happens, and what people should bring." locked={locked} />
          <ImageField label="Photo" picked={form.values.photo} current={event?.eventImage} onPick={(v) => form.set('photo', v)} locked={locked} />
        </Group>
      )}
    />
  );
}

import React from 'react';
import { CollectionScreen, Group, Status, SwitchField, TextField } from '../../components/ui';
import { RoomBooking } from '../../types';
import { formatMoney, isEmail, plural } from '../../utils/format';

interface RoomForm {
  name: string;
  place: string;
  price: string;
  occupancy: string;
  email: string;
  description: string;
  available: boolean;
}

export function RoomBookingScreen() {
  return (
    <CollectionScreen<RoomBooking, RoomForm>
      module="rooms"
      endpoint="/roombooking"
      one="room"
      many="rooms"
      icon="bed-outline"
      nameOf={(room) => room.name}
      searchOf={(room) => `${room.name} ${room.place || ''} ${room.description || ''}`}
      searchHint="Search by room or place"
      filters={[
        { id: 'all', label: 'All', test: () => true },
        { id: 'open', label: 'Open', test: (room) => room.available },
        { id: 'closed', label: 'Closed', test: (room) => !room.available },
      ]}
      rowOf={(room) => ({
        title: room.name,
        image: room.images?.[0],
        lines: [room.place, `${formatMoney(room.price)} a night · sleeps ${room.occupancy || 1}`],
        status: room.available ? <Status label="Open for booking" tone="success" /> : <Status label="Closed" tone="neutral" />,
      })}
      blank={() => ({ name: '', place: '', price: '', occupancy: '', email: '', description: '', available: true })}
      toForm={(room) => ({
        name: room.name || '',
        place: room.place || '',
        price: String(room.price || ''),
        occupancy: String(room.occupancy || ''),
        email: room.email || '',
        description: room.description || '',
        available: room.available ?? true,
      })}
      rules={(form) => ({
        name: !form.name.trim() && 'Give the room a name.',
        place: !form.place.trim() && 'Say which ashram or building it is in.',
        price: !(Number(form.price) > 0) && 'Enter the price for one night, such as 1500.',
        occupancy: !!form.occupancy && !(Number(form.occupancy) > 0) && 'Use a number, such as 3.',
        email: !isEmail(form.email) && 'Enter the email that receives bookings.',
      })}
      toBody={(form) => ({
        name: form.name.trim(),
        place: form.place.trim(),
        price: Number(form.price),
        occupancy: Number(form.occupancy) || 1,
        email: form.email.trim(),
        description: form.description.trim(),
        available: form.available,
      })}
      note="Appears in the app and on the website as soon as you save."
      createLabel="Add room"
      createdText="Room added"
      fields={(form, room, locked) => (
        <Group>
          <SwitchField label="Open for booking" text={form.values.available ? 'Devotees can ask for this room.' : `Nobody can ask for ${room ? 'this room' : 'it'} until you turn this on.`} value={form.values.available} onChange={(v) => form.set('available', v)} locked={locked} />
          <TextField label="Room name" required value={form.values.name} onChange={(v) => form.set('name', v)} error={form.errors.name} locked={locked} />
          <TextField label="Place" required value={form.values.place} onChange={(v) => form.set('place', v)} error={form.errors.place} placeholder="Haridwar Ashram" locked={locked} />
          <TextField label="Price for one night, in rupees" required value={form.values.price} onChange={(v) => form.set('price', v)} error={form.errors.price} keyboardType="number-pad" locked={locked} />
          <TextField label="How many people it sleeps" value={form.values.occupancy} onChange={(v) => form.set('occupancy', v)} error={form.errors.occupancy} hint={form.values.occupancy ? plural(Number(form.values.occupancy) || 0, 'person', 'people') : 'Leave empty for one person.'} keyboardType="number-pad" locked={locked} />
          <TextField label="Contact email" required value={form.values.email} onChange={(v) => form.set('email', v)} error={form.errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} locked={locked} />
          <TextField label="Description" multiline value={form.values.description} onChange={(v) => form.set('description', v)} locked={locked} />
        </Group>
      )}
    />
  );
}

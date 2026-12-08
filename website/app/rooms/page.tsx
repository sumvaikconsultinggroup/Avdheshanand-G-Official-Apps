'use client';

import { useEffect, useState } from 'react';
import { BedDouble, MapPin, Users } from 'lucide-react';
import api from '@/lib/api';
import { PageHero } from '@/components/ui/PageHero';

type Room = {
  _id: string;
  name?: string;
  place?: string;
  price?: number;
  occupancy?: number;
  available?: boolean;
  isBooked?: boolean;
  isDeleted?: boolean;
  description?: string;
  images?: string[];
};

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/roombooking')
      .then((response) => {
        const data = response.data?.data || response.data || [];
        const list = Array.isArray(data) ? data : [];
        setRooms(list.filter((room: Room) => room.isDeleted !== true));
      })
      .catch(() => setRooms([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHero
        eyebrow="Harihar Ashram"
        title="Ashram stay"
        subtitle="Rooms listed here are the same rooms managed in the admin app and the dashboard."
      />
      <section className="container-custom section-padding">
        {loading ? (
          <p className="text-center text-stone-500">Loading rooms…</p>
        ) : rooms.length === 0 ? (
          <p className="text-center text-stone-500">No rooms are listed right now.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {rooms.map((room) => {
              const image = room.images?.find((src) => typeof src === 'string' && src.startsWith('http'));
              const open = room.available !== false && room.isBooked !== true;
              return (
                <article key={room._id} className="overflow-hidden rounded-3xl border border-stone-200 bg-white">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt={room.name || 'Ashram room'} className="h-52 w-full object-cover" />
                  ) : null}
                  <div className="space-y-3 p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-xl font-semibold text-stone-900">{room.name || 'Room'}</h2>
                      <span className={`rounded-full px-3 py-1 text-xs ${open ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'}`}>
                        {open ? 'Available' : 'Booked'}
                      </span>
                    </div>
                    {room.place ? (
                      <p className="flex items-center gap-2 text-sm text-stone-600">
                        <MapPin size={16} /> {room.place}
                      </p>
                    ) : null}
                    <p className="flex items-center gap-4 text-sm text-stone-600">
                      <span className="inline-flex items-center gap-1"><Users size={16} /> {room.occupancy || 1}</span>
                      <span className="inline-flex items-center gap-1"><BedDouble size={16} /> ₹{room.price || 0}</span>
                    </p>
                    {room.description ? <p className="text-sm leading-6 text-stone-600">{room.description}</p> : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

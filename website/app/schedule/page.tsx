import { Contact } from '@/components/sections/Contact';
import { Events } from '@/components/sections/Events';
import { ScheduleBoard } from '@/components/sections/ScheduleBoard';
import { ScheduleHero } from '@/components/sections/ScheduleHero';

export const metadata = {
  title: 'Schedule & Events | Swami Avdheshanand Giri Ji Maharaj',
  description: 'View upcoming satsangs, discourses, and spiritual events by Swami Avdheshanand Giri Ji Maharaj.',
};

export default function SchedulePage() {
  return (
    <div>
      <ScheduleHero />
      <ScheduleBoard />
      <Events />
      <Contact />
    </div>
  );
}

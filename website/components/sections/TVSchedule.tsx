// website/components/sections/TVSchedule.tsx
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Tv, Radio, MonitorPlay, Clock } from "lucide-react";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Schedule {
  _id: string;
  channelName: string;
  channel: string;
  programName: string;
  dayOfWeek: number[];
  timeSlot: string;
  duration: number;
}

const channelIcon: Record<string, typeof Tv> = {
  sanskar: Tv,
  aastha: Radio,
  other: MonitorPlay,
};

export default function TVSchedule() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
        const res = await axios.get(`${apiUrl}/api/tv-schedule`);
        if (res.data.success) setSchedules(res.data.data);
      } catch {
        // Silently fail
      }
    };
    fetchSchedules();
  }, []);

  if (schedules.length === 0) return null;

  return (
    <section className="border-t border-[var(--line-soft)] bg-[var(--bg-raised)] py-16 md:py-20">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-10 text-center">
            <p className="eyebrow eyebrow-center">On air</p>
            <h2 className="heading-display mt-4 text-3xl md:text-4xl">Watch on Television</h2>
            <p className="mt-3 text-sm text-[var(--text-soft)]">
              Swami Ji&apos;s pravachans on national TV channels
            </p>
          </div>

          <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
            {schedules.map((schedule) => {
              const Icon = channelIcon[schedule.channel] || Tv;
              return (
                <div key={schedule._id} className="card-editorial p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--brand-gold)]">
                      <Icon className="h-4 w-4" />
                      {schedule.channelName}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-soft)]">
                      <Clock className="h-3 w-3" />
                      {schedule.timeSlot} · {schedule.duration} min
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-xl text-[var(--text-strong)]">
                    {schedule.programName}
                  </h3>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {schedule.dayOfWeek.map((d) => (
                      <span
                        key={d}
                        className="rounded-full border border-[var(--line-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-body)]"
                      >
                        {DAY_NAMES[d]}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

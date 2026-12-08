// website/components/sections/LiveBanner.tsx
"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import axios from "axios";
import { ArrowRight } from "lucide-react";

export default function LiveBanner() {
  const [isLive, setIsLive] = useState(false);
  const [streamTitle, setStreamTitle] = useState("");

  useEffect(() => {
    const checkLive = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
        const res = await axios.get(`${apiUrl}/api/livestream/active`);
        if (res.data.success && res.data.data.isLiveNow) {
          setIsLive(true);
          setStreamTitle(res.data.data.active.title);
        } else {
          setIsLive(false);
          setStreamTitle("");
        }
      } catch {
        setIsLive(false);
        setStreamTitle("");
      }
    };
    checkLive();
    const interval = setInterval(checkLive, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <AnimatePresence>
      {isLive && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden bg-[var(--brand-maroon-deep)] text-[var(--text-inverse)]"
        >
          <Link href="/live" className="group block">
            <div className="container-custom flex items-center justify-center gap-4 py-3 text-[13px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e8b04b] opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#e8b04b]" />
                </span>
                Live now
              </span>
              <span className="hidden truncate font-medium text-white/85 sm:inline">
                {streamTitle}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--brand-gold-bright)] transition-colors group-hover:text-white">
                Watch
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

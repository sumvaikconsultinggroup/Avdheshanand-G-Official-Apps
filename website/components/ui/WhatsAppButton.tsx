'use client';

import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';

export function WhatsAppButton() {
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919410160022';
  const welcomeMessage = encodeURIComponent(
    'Hari Om. I would like to know more about Swami Ji and upcoming programs.'
  );

  return (
    <motion.a
      href={`https://wa.me/${whatsappNumber}?text=${welcomeMessage}`}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="whatsapp-button"
      className="fixed bottom-5 right-5 z-50 group"
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      initial={{ y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.6, duration: 0.35, ease: 'easeOut' }}
      aria-label="Chat on WhatsApp"
    >
      <span
        className="relative flex h-14 w-14 items-center justify-center rounded-full text-[#f4ead8] transition-all duration-300"
        style={{
          background: 'linear-gradient(160deg, #6b1c27, #3a0e16)',
          boxShadow: '0 20px 36px -12px rgba(41, 17, 16, 0.45), inset 0 0 0 1px rgba(201,155,63,0.35)',
        }}
      >
        <MessageCircle className="h-6 w-6 transition-transform duration-300 group-hover:scale-110" />
      </span>
      <span
        className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-full border border-[var(--line-soft)] bg-[var(--bg-raised)] px-4 py-2 text-[13px] text-[var(--text-strong)] opacity-0 shadow-[var(--shadow-card)] transition-opacity duration-300 group-hover:opacity-100"
      >
        Chat with us
      </span>
    </motion.a>
  );
}

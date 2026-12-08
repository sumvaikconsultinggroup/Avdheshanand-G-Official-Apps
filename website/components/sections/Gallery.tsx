'use client';

import { motion, AnimatePresence, useInView } from 'framer-motion';
import Image from 'next/image';
import { useState, useEffect, useCallback, useRef } from 'react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { X, ChevronLeft, ChevronRight, Loader2, Camera } from 'lucide-react';
import { fetchData } from '@/lib/api';

// Fallback images
const fallbackImages = [
  { src: '/assets/Ig1.jpg', alt: 'Spiritual discourse', caption: 'Sacred teachings and divine wisdom' },
  { src: '/assets/Ig2.jpg', alt: 'Meditation session', caption: 'Deep meditation and inner peace' },
  { src: '/assets/Ig3.jpg', alt: 'Temple ceremony', caption: 'Traditional temple rituals' },
  { src: '/assets/Ig4.jpg', alt: 'Community gathering', caption: 'Devotees united in faith' },
  { src: '/assets/Ig5.jpg', alt: 'Devotees meeting', caption: 'Blessings and spiritual guidance' },
  { src: '/assets/Ig6.jpeg', alt: 'Ashram activities', caption: 'Daily life at the ashram' },
];

interface GalleryImage {
  _id?: string;
  src?: string;
  image?: string;
  url?: string;
  alt?: string;
  title?: string;
  caption?: string;
}

interface GalleryProps {
  images?: GalleryImage[];
}

export function Gallery({ images: propImages }: GalleryProps) {
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(propImages || []);
  const [lightbox, setLightbox] = useState<{ isOpen: boolean; index: number }>({ isOpen: false, index: 0 });
  const [loading, setLoading] = useState(!propImages);
  const [direction, setDirection] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  useEffect(() => {
    if (propImages && propImages.length > 0) {
      setGalleryImages(propImages);
      setLoading(false);
      return;
    }

    const loadImages = async () => {
      try {
        const data = await fetchData<GalleryImage[]>('/glimpse');
        if (data && Array.isArray(data) && data.length > 0) {
          const mappedImages = data.map((img: GalleryImage) => ({
            src: img.src || img.image || img.url || '/assets/Ig1.jpg',
            alt: img.alt || img.title || img.caption || 'Sacred moment',
            caption: img.caption || img.title || img.alt || 'A glimpse of divine grace',
          }));
          setGalleryImages(mappedImages);
        } else {
          setGalleryImages(fallbackImages);
        }
      } catch {
        setGalleryImages(fallbackImages);
      } finally {
        setLoading(false);
      }
    };

    loadImages();
  }, [propImages]);

  const openLightbox = (index: number) => {
    setLightbox({ isOpen: true, index });
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = useCallback(() => {
    setLightbox({ isOpen: false, index: 0 });
    document.body.style.overflow = 'unset';
  }, []);

  const nextImage = useCallback(() => {
    setDirection(1);
    setLightbox(prev => ({ ...prev, index: (prev.index + 1) % galleryImages.length }));
  }, [galleryImages.length]);

  const prevImage = useCallback(() => {
    setDirection(-1);
    setLightbox(prev => ({ ...prev, index: (prev.index - 1 + galleryImages.length) % galleryImages.length }));
  }, [galleryImages.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightbox.isOpen) return;

      switch (e.key) {
        case 'Escape':
          closeLightbox();
          break;
        case 'ArrowRight':
          nextImage();
          break;
        case 'ArrowLeft':
          prevImage();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightbox.isOpen, closeLightbox, nextImage, prevImage]);

  const getImageSrc = (image: GalleryImage) => {
    return image.src || image.image || image.url || '/assets/Ig1.jpg';
  };

  const getImageAlt = (image: GalleryImage) => {
    return image.alt || image.title || image.caption || 'Sacred moment';
  };

  const getImageCaption = (image: GalleryImage) => {
    return image.caption || image.title || image.alt || 'A glimpse of divine grace';
  };

  // Alternate aspect ratios for a quiet masonry rhythm
  const isTallImage = (index: number) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    return (col + row) % 2 === 1;
  };

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction < 0 ? 300 : -300,
      opacity: 0,
    }),
  };

  return (
    <section id="gallery" ref={sectionRef} className="section-padding grain relative overflow-hidden">
      <div className="container-wide relative z-10">
        <SectionHeading
          eyebrow="Glimpses"
          title="Sacred Moments"
          subtitle="Glimpses of divine grace and spiritual gatherings"
        />

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
            <p className="text-sm text-[var(--text-soft)]">Loading gallery...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && galleryImages.length === 0 && (
          <div className="py-20 text-center">
            <Camera className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
            <h3 className="font-display text-2xl text-[var(--text-strong)]">No Images Found</h3>
            <p className="mt-2 text-sm text-[var(--text-soft)]">Check back later for new photos.</p>
          </div>
        )}

        {/* Masonry Gallery Grid */}
        {!loading && galleryImages.length > 0 && (
          <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
            {galleryImages.map((image, index) => (
              <motion.figure
                key={image._id || index}
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
                transition={{ delay: (index % 6) * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => openLightbox(index)}
                className="group cursor-pointer break-inside-avoid"
              >
                <div
                  className={`relative overflow-hidden rounded-2xl ${
                    isTallImage(index) ? 'aspect-[3/4]' : 'aspect-[4/3]'
                  }`}
                >
                  <Image
                    src={getImageSrc(image)}
                    alt={getImageAlt(image)}
                    fill
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />

                  {/* Inner hairline */}
                  <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]" />

                  {/* Hover veil + caption */}
                  <div className="absolute inset-0 flex items-end bg-gradient-to-t from-[#1d0e11]/75 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                    <figcaption className="w-full p-5">
                      <span className="mb-2.5 block h-px w-8 bg-[var(--brand-gold-bright)]/70 transition-all duration-500 group-hover:w-14" />
                      <p className="line-clamp-2 font-spiritual text-[15px] italic text-[#f4ead8]">
                        {getImageCaption(image)}
                      </p>
                    </figcaption>
                  </div>
                </div>
              </motion.figure>
            ))}
          </div>
        )}

        {/* Lightbox */}
        <AnimatePresence>
          {lightbox.isOpen && galleryImages.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-50 flex items-center justify-center"
              onClick={closeLightbox}
            >
              {/* Backdrop */}
              <div className="absolute inset-0 bg-[#160a0c]/95 backdrop-blur-md" />

              {/* Close */}
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.15 }}
                onClick={closeLightbox}
                aria-label="Close"
                className="absolute right-5 top-5 z-10 rounded-full border border-white/15 p-3 text-white/70 transition-colors duration-300 hover:border-[var(--brand-gold-bright)]/60 hover:text-[var(--brand-gold-bright)]"
              >
                <X className="h-5 w-5" />
              </motion.button>

              {/* Prev / Next */}
              <motion.button
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 }}
                onClick={(e) => { e.stopPropagation(); prevImage(); }}
                aria-label="Previous image"
                className="absolute left-4 z-10 rounded-full border border-white/15 p-3.5 text-white/70 transition-colors duration-300 hover:border-[var(--brand-gold-bright)]/60 hover:text-[var(--brand-gold-bright)] md:left-8"
              >
                <ChevronLeft className="h-6 w-6" />
              </motion.button>
              <motion.button
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 }}
                onClick={(e) => { e.stopPropagation(); nextImage(); }}
                aria-label="Next image"
                className="absolute right-4 z-10 rounded-full border border-white/15 p-3.5 text-white/70 transition-colors duration-300 hover:border-[var(--brand-gold-bright)]/60 hover:text-[var(--brand-gold-bright)] md:right-8"
              >
                <ChevronRight className="h-6 w-6" />
              </motion.button>

              {/* Image */}
              <div
                className="relative mx-4 h-[70vh] w-full max-w-5xl md:mx-8"
                onClick={(e) => e.stopPropagation()}
              >
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={lightbox.index}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ type: 'tween', duration: 0.3 }}
                    className="absolute inset-0"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-xl">
                      <Image
                        src={getImageSrc(galleryImages[lightbox.index])}
                        alt={getImageAlt(galleryImages[lightbox.index])}
                        fill
                        className="object-contain"
                        priority
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Caption and counter */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 text-center"
              >
                <p className="mx-auto mb-2 max-w-2xl px-4 font-spiritual text-lg italic text-[#f4ead8]/90 md:text-xl">
                  {getImageCaption(galleryImages[lightbox.index])}
                </p>
                <p className="text-xs font-semibold tracking-[0.3em] text-[var(--brand-gold-bright)]/70">
                  {lightbox.index + 1} — {galleryImages.length}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

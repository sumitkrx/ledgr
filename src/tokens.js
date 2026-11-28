import { useSyncExternalStore } from 'react';

// Non-component helpers shared by the UI (kept apart from ui.jsx so hot reload stays instant).

export const cx = (...parts) => parts.filter(Boolean).join(' ');
export const EASE = [0.2, 0.7, 0.2, 1];

/* ---------- category / data tones (literal class names so Tailwind keeps them) ---------- */
export const TONE = {
  1: { dot: 'bg-indigo-500', text: 'text-indigo-600' },
  2: { dot: 'bg-amber-500', text: 'text-amber-600' },
  3: { dot: 'bg-emerald-500', text: 'text-emerald-600' },
  4: { dot: 'bg-rose-500', text: 'text-rose-600' },
  5: { dot: 'bg-violet-500', text: 'text-violet-600' },
  6: { dot: 'bg-sky-500', text: 'text-sky-600' },
  7: { dot: 'bg-zinc-400', text: 'text-zinc-500' },
};

/* ---------- form field classes ---------- */
export const inputClass =
  'w-full rounded-xl border border-black/10 bg-white px-3.5 text-base text-zinc-900 shadow-[0_1px_2px_rgb(16_24_40/0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-zinc-400 hover:border-black/20 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 sm:text-[0.9375rem]';

// native <select> with a chevron (the arrow lives in index.css: .select-chevron)
export const selectClass = cx(inputClass, 'select-chevron cursor-pointer appearance-none pr-9');

/* ---------- media query ---------- */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

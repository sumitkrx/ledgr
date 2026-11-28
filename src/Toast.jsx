import { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import Bi from './Bi';
import Icon from './Icon';
import { cx } from './tokens';
import { dismiss, items, listeners } from './notify';

const ICON = {
  success: { name: 'success', className: 'text-emerald-400' },
  error: { name: 'error', className: 'text-rose-400' },
  info: { name: 'info', className: 'text-indigo-300' },
};

export function Toaster() {
  const [list, setList] = useState(items);
  useEffect(() => {
    listeners.add(setList);
    return () => listeners.delete(setList);
  }, []);
  return (
    <div
      className="toaster pointer-events-none fixed inset-x-0 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-[80] mx-auto flex w-[min(28rem,calc(100vw-1.5rem))] flex-col gap-2 lg:inset-x-auto lg:right-6 lg:bottom-6"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {list.map((t) => <ToastItem key={t.id} t={t} />)}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ t }) {
  useEffect(() => {
    const timer = setTimeout(() => dismiss(t.id), t.duration);
    return () => clearTimeout(timer);
  }, [t]);

  return (
    <m.div
      layout
      role={t.tone === 'error' ? 'alert' : 'status'}
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 500, damping: 38 }}
      className={cx(
        'pointer-events-auto flex items-center gap-3 rounded-2xl py-2.5 pl-3.5 pr-2 text-white shadow-[0_12px_32px_-8px_rgb(9_9_11/0.45)] ring-1 ring-white/10',
        t.tone === 'error' ? 'bg-zinc-900' : 'bg-zinc-900/95 backdrop-blur',
      )}
    >
      <Icon name={ICON[t.tone].name} size={18} strokeWidth={2} className={ICON[t.tone].className} />
      <div className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">
        <Bi hi={t.hi} en={t.en} />
      </div>
      {t.action && (
        <button
          type="button"
          onClick={() => { t.action.onClick(); dismiss(t.id); }}
          className="min-h-9 shrink-0 rounded-xl bg-white/10 px-3 text-sm font-semibold text-indigo-200 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          <Bi hi={t.action.hi} en={t.action.en} inline />
        </button>
      )}
      <button
        type="button"
        onClick={() => dismiss(t.id)}
        aria-label="Dismiss"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white/50 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Icon name="x" size={16} />
      </button>
    </m.div>
  );
}

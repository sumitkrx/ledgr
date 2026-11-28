import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { FONT_SIZES } from './useFontSize';
import Bi from './Bi';
import Icon from './Icon';
import { Badge, Button, Spinner } from './ui';
import { cx } from './tokens';

// "Text size" button in the top bar that opens the size picker
const SYNC_TEXT = {
  local:   { icon: 'check', tone: 'text-emerald-600', hi: 'इस डिवाइस पर सहेजा गया', en: 'Saved on this device · sign in to keep it everywhere' },
  loading: { icon: null,    tone: 'text-zinc-500',    hi: 'आपकी पसंद लोड हो रही है…', en: 'Loading your setting' },
  saving:  { icon: null,    tone: 'text-zinc-500',    hi: 'सहेजा जा रहा है…', en: 'Saving to your account' },
  synced:  { icon: 'check', tone: 'text-emerald-600', hi: 'आपके खाते में सहेजा गया — हर डिवाइस पर', en: 'Saved to your account, on every device' },
  error:   { icon: 'alert', tone: 'text-amber-600',   hi: 'सिर्फ़ इस डिवाइस पर सहेजा गया', en: "Couldn't reach your account; saved on this device" },
};

export function FontSizePicker({ size, onChange, sync = 'local' }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const current = FONT_SIZES.find((s) => s.id === size);
  const index = FONT_SIZES.findIndex((s) => s.id === size);
  const status = SYNC_TEXT[sync];

  return (
    <div className="relative" ref={wrap}>
      <Button
        variant="ghost"
        size="sm"
        className={cx(open && 'bg-black/[0.05] text-zinc-900')}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="अक्षर का आकार · Text size"
      >
        <Icon name="type" size={16} />
        <span className="hidden sm:inline"><Bi hi="अक्षर" en="Text size" inline /></span>
      </Button>

      <AnimatePresence>
        {open && (
          <m.div
            role="dialog"
            aria-label="Text size"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 520, damping: 36 }}
            className="tile-surface fixed inset-x-4 top-16 z-50 origin-top rounded-2xl p-4 shadow-[0_16px_40px_-12px_rgb(16_24_40/0.22)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+0.5rem)] sm:w-80 sm:origin-top-right"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <Bi hi="अक्षर का आकार" en="Text size" className="text-sm font-semibold text-zinc-900" />
              <Badge><Bi hi={current.hi} en={current.en} inline /></Badge>
            </div>

            <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Text size">
              {FONT_SIZES.map((s) => {
                const on = size === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onChange(s.id)}
                    className={cx(
                      'flex min-h-20 flex-col items-center justify-end gap-0.5 rounded-xl border px-1 pb-2 pt-2.5 transition-[background-color,border-color,color,transform] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20',
                      on ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-[inset_0_0_0_1px_var(--color-indigo-500)]' : 'border-black/[0.08] text-zinc-600 hover:border-black/20 hover:text-zinc-900',
                    )}
                  >
                    {/* fixed px on purpose: these preview the sizes themselves */}
                    <span lang="hi" className="font-semibold leading-none" style={{ fontSize: s.px + 4 + 'px' }}>अ</span>
                    <span lang="hi" className="text-[13px] font-semibold leading-tight">{s.hi}</span>
                    <span className={cx('text-[11px] leading-tight', on ? 'text-indigo-500' : 'text-zinc-400')}>{s.en}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-black/[0.06] pt-3">
              <Button size="sm" className="w-10 px-0" disabled={index === 0} onClick={() => onChange(FONT_SIZES[index - 1].id)} aria-label="Smaller text">
                <span lang="hi">अ−</span>
              </Button>
              <p className="m-0 min-w-0 flex-1 text-center font-medium leading-snug text-zinc-900">
                <span lang="hi">50 बोरी सीमेंट · <span className="num">₹21,500</span></span>
                <span className="block text-[0.85em] font-normal text-zinc-400">50 bags cement</span>
              </p>
              <Button size="sm" className="w-10 px-0" disabled={index === FONT_SIZES.length - 1} onClick={() => onChange(FONT_SIZES[index + 1].id)} aria-label="Larger text">
                <span lang="hi">अ+</span>
              </Button>
            </div>

            <p className={cx('m-0 mt-3 flex items-center gap-1.5 text-xs', status.tone)} role="status" aria-live="polite">
              {status.icon ? <Icon name={status.icon} size={13} /> : <Spinner className="size-3.5" />}
              <Bi hi={status.hi} en={status.en} inline />
            </p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

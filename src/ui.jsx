import { useEffect, useId, useRef } from 'react';
import { AnimatePresence, m, useDragControls } from 'motion/react';
import Icon from './Icon';
import { cx, EASE } from './tokens';

// Small shared building blocks for the bento UI: tiles, buttons, badges, inputs, dialogs.


/* ---------- tile: the bento card ---------- */
const TILE_BASE = 'tile-surface relative rounded-3xl';
const TILE_HOVER =
  'transition-[border-color,box-shadow,transform] duration-200 ease-out-soft hover:-translate-y-0.5 hover:border-black/[0.12] hover:shadow-[inset_0_1px_0_#fff,0_8px_24px_-12px_rgb(16_24_40/0.18)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20';

// `index` staggers the entrance a little; `interactive` adds the hover lift (for links/buttons)
export function Tile({ as = 'div', className, interactive, index = 0, children, ...rest }) {
  const C = m[as];
  return (
    <C
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE, delay: Math.min(index, 8) * 0.04 }}
      className={cx(TILE_BASE, interactive && TILE_HOVER, className)}
      {...rest}
    >
      {children}
    </C>
  );
}

export function Skeleton({ className }) {
  return <div className={cx('animate-pulse rounded-3xl bg-black/[0.045]', className)} />;
}

/* ---------- buttons ---------- */
const BTN_BASE =
  'relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out-soft active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/25';
const BTN_VARIANT = {
  primary: 'bg-indigo-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(79_70_229/0.3)] hover:bg-indigo-500',
  secondary: 'border border-black/10 bg-white text-zinc-800 shadow-[0_1px_2px_rgb(16_24_40/0.04)] hover:border-black/20 hover:bg-zinc-50',
  ghost: 'text-zinc-600 hover:bg-black/[0.04] hover:text-zinc-900',
  danger: 'text-zinc-500 hover:bg-rose-50 hover:text-rose-600',
};
const BTN_SIZE = {
  sm: 'min-h-9 rounded-xl px-3 text-sm pointer-coarse:min-h-10',
  md: 'min-h-10 rounded-xl px-4 text-sm',
  lg: 'min-h-12 rounded-2xl px-5 text-[0.9375rem]',
};

export function Button({ as = 'button', variant = 'secondary', size = 'md', className, children, ...rest }) {
  const C = as;
  return (
    <C className={cx(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], className)} {...(as === 'button' ? { type: 'button' } : {})} {...rest}>
      {children}
    </C>
  );
}

export function IconButton({ icon, label, variant = 'ghost', size = 16, className, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(BTN_BASE, BTN_VARIANT[variant], 'size-9 rounded-xl pointer-coarse:size-10', className)}
      {...rest}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

export function Spinner({ className }) {
  return <Icon name="loader" size={16} className={cx('animate-spin', className)} />;
}

/* ---------- badges ---------- */
const BADGE_TONE = {
  neutral: 'bg-zinc-100 text-zinc-600',
  indigo: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/15',
  paid: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
};

export function Badge({ as = 'span', tone = 'neutral', className, children, ...rest }) {
  const C = as;
  return (
    <C
      className={cx(
        'inline-flex min-h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium',
        BADGE_TONE[tone],
        as === 'button' && 'transition-[filter,transform] hover:brightness-95 active:scale-95 pointer-coarse:min-h-8 pointer-coarse:px-3',
        className,
      )}
      {...rest}
    >
      {children}
    </C>
  );
}

export const Dot = ({ className }) => <span aria-hidden="true" className={cx('size-1.5 shrink-0 rounded-full', className)} />;

/* ---------- segmented control with a sliding indicator ---------- */
export function Segmented({ value, onChange, options, label, className, role = 'tablist' }) {
  const id = useId();
  return (
    <div role={role} aria-label={label} className={cx('inline-flex max-w-full rounded-2xl bg-black/[0.045] p-1', className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role={role === 'tablist' ? 'tab' : undefined}
            aria-selected={role === 'tablist' ? on : undefined}
            aria-pressed={role === 'tablist' ? undefined : on}
            onClick={() => onChange(o.value)}
            className={cx(
              'relative flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-1 text-sm sm:px-3 sm:py-0 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 pointer-coarse:min-h-10',
              on ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-800',
            )}
          >
            {on && (
              <m.span
                layoutId={id}
                className="absolute inset-0 rounded-xl bg-white shadow-[0_1px_2px_rgb(16_24_40/0.08)] ring-1 ring-black/5"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- form fields ---------- */
export function Field({ label, optional, className, children }) {
  return (
    <label className={cx('flex min-w-0 flex-col gap-1.5', className)}>
      <span className="flex items-end justify-between gap-2 text-[0.8125rem] font-medium text-zinc-700">
        {label}
        {optional && <span className="text-xs font-normal text-zinc-400">{optional}</span>}
      </span>
      {children}
    </label>
  );
}

/* ---------- label used at the top of stat tiles ---------- */
export function StatLabel({ icon, dot, children, className }) {
  return (
    <span className={cx('flex items-center gap-2 text-[0.8125rem] font-medium text-zinc-500', className)}>
      {icon && <Icon name={icon} size={15} className="text-zinc-400" />}
      {dot && <Dot className={dot} />}
      {children}
    </span>
  );
}

export function Avatar({ name = '', src, className }) {
  const letters = name.trim().split(/\s+/).filter(Boolean);
  const text = ((letters[0]?.[0] || '?') + (letters.length > 1 ? letters[letters.length - 1][0] : '')).toUpperCase();
  if (src) return <img src={src} alt="" referrerPolicy="no-referrer" className={cx('size-8 shrink-0 rounded-full object-cover ring-1 ring-black/5', className)} />;
  return (
    <span className={cx('inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-600 ring-1 ring-black/5', className)}>
      {text}
    </span>
  );
}

/* ---------- empty state ---------- */
export function EmptyState({ icon, title, text, action, className }) {
  return (
    <m.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: EASE }}
      className={cx('flex flex-col items-center gap-3 rounded-3xl border border-dashed border-black/[0.12] px-6 py-12 text-center', className)}
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-zinc-500 ring-1 ring-black/[0.06]">
        <Icon name={icon} size={22} />
      </span>
      <div className="font-semibold tracking-tight text-zinc-900">{title}</div>
      {text && <div className="max-w-sm text-sm text-zinc-500">{text}</div>}
      {action}
    </m.div>
  );
}

/* ---------- dialog: centered on desktop, a draggable bottom sheet on phones ---------- */
export function Dialog({ open, onClose, title, children, className }) {
  const titleId = useId();
  const panel = useRef(null);
  const drag = useDragControls();

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    html.classList.add('has-dialog');
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const focus = setTimeout(() => {
      if (!panel.current?.contains(document.activeElement)) panel.current?.focus({ preventScroll: true });
    }, 60);
    return () => {
      html.classList.remove('has-dialog');
      window.removeEventListener('keydown', onKey);
      clearTimeout(focus);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          key="dialog"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 1 }}
          exit={{ opacity: 1 }}
        >
          <m.div
            className="absolute inset-0 bg-zinc-950/25 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <m.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={cx(
              'tile-surface relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl outline-none sm:max-w-lg sm:rounded-3xl',
              className,
            )}
            initial={{ y: 56, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 56, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(e, info) => {
              if (info.offset.y > 110 || info.velocity.y > 650) onClose();
            }}
          >
            <header
              className="flex-none touch-none select-none border-b border-black/[0.06] px-5 pb-4 pt-3 sm:px-6 sm:pt-5"
              onPointerDown={(e) => e.pointerType !== 'mouse' && drag.start(e)}
            >
              <span aria-hidden="true" className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden" />
              <div className="flex items-start justify-between gap-4">
                <h2 id={titleId} className="text-lg font-semibold tracking-tight text-zinc-900">{title}</h2>
                <IconButton icon="x" label="Close" onClick={onClose} className="-mr-2 -mt-1" />
              </div>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

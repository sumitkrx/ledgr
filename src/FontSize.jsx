import { useEffect, useRef, useState } from 'react';
import { FONT_SIZES } from './useFontSize';
import Bi from './Bi';
import Icon from './Icon';

// "Aa" button in the top bar that opens the size picker
const SYNC_TEXT = {
  local:   { icon: 'check', tone: 'ok',   hi: 'इस डिवाइस पर सहेजा गया', en: 'Saved on this device · sign in to keep it everywhere' },
  loading: { icon: null,    tone: 'info', hi: 'आपकी पसंद लोड हो रही है…', en: 'Loading your setting' },
  saving:  { icon: null,    tone: 'info', hi: 'सहेजा जा रहा है…', en: 'Saving to your account' },
  synced:  { icon: 'check', tone: 'ok',   hi: 'आपके खाते में सहेजा गया — हर डिवाइस पर', en: 'Saved to your account, on every device' },
  error:   { icon: 'alert', tone: 'err',  hi: 'सिर्फ़ इस डिवाइस पर सहेजा गया', en: "Couldn't reach your account; saved on this device" },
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

  return (
    <div className="font-picker" ref={wrap}>
      <button
        className={'btn btn-ghost btn-sm' + (open ? ' active' : '')}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open} aria-haspopup="dialog"
        title="अक्षर का आकार · Text size"
      >
        <Icon name="type" size={16} /><span className="hide-sm"><Bi hi="अक्षर" en="Text size" inline /></span>
      </button>

      {open && (
        <div className="card popover" role="dialog" aria-label="Text size">
          <div className="popover-head">
            <Bi hi="अक्षर का आकार" en="Text size" />
            <span className="badge neutral"><Bi hi={current.hi} en={current.en} inline /></span>
          </div>

          <div className="size-options" role="radiogroup" aria-label="Text size">
            {FONT_SIZES.map((s) => (
              <button
                key={s.id} role="radio" aria-checked={size === s.id}
                className={'size-option' + (size === s.id ? ' on' : '')}
                onClick={() => onChange(s.id)}
              >
                <span className="size-glyph" style={{ fontSize: s.px + 4 + 'px' }} lang="hi">अ</span>
                <span className="size-name" lang="hi">{s.hi}</span>
                <span className="size-en">{s.en}</span>
              </button>
            ))}
          </div>

          <div className="size-stepper">
            <button className="btn btn-sm" disabled={index === 0} onClick={() => onChange(FONT_SIZES[index - 1].id)} aria-label="Smaller text">
              <span lang="hi">अ−</span>
            </button>
            <p className="size-preview">
              <span lang="hi">50 बोरी सीमेंट · ₹21,500</span>
              <span className="bi-text-en">50 bags cement</span>
            </p>
            <button className="btn btn-sm" disabled={index === FONT_SIZES.length - 1} onClick={() => onChange(FONT_SIZES[index + 1].id)} aria-label="Larger text">
              <span lang="hi">अ+</span>
            </button>
          </div>

          <p className={'popover-foot ' + SYNC_TEXT[sync].tone} role="status" aria-live="polite">
            {SYNC_TEXT[sync].icon ? <Icon name={SYNC_TEXT[sync].icon} size={13} /> : <span className="spinner sm" />}
            <Bi hi={SYNC_TEXT[sync].hi} en={SYNC_TEXT[sync].en} inline />
          </p>
        </div>
      )}
    </div>
  );
}

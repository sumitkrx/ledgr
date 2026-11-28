import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import Bi from './Bi';
import { addDoc, updateDoc } from 'firebase/firestore';
import { expenseDoc, expensesCol } from './firebase';
import { categoryTone, today, yesterday } from './utils';
import { translateExpense } from './translate';
import Icon from './Icon';
import { toast } from './notify';
import { Button, Field, Spinner } from './ui';
import { cx, EASE, inputClass, TONE } from './tokens';

// Category picker. The list opens inline, right under the field, inside the form —
// not as the browser's native popup, which can open off-screen inside a bottom sheet.
function CategorySelect({ categories, value, onChange }) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const listId = useId();
  const button = useRef(null);
  const list = useRef(null);
  const c = categories.find((x) => x.id === value) || categories[0];

  // when it opens: bring the whole list into view and put focus on the current choice
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      list.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      list.current?.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    }, 180);
    return () => clearTimeout(t);
  }, [open]);

  function pick(id) {
    onChange(id);
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }

  function onListKey(e) {
    const options = [...list.current.querySelectorAll('[role="option"]')];
    const i = options.indexOf(document.activeElement);
    const go = (j) => { e.preventDefault(); options[(j + options.length) % options.length]?.focus(); };
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(i + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(options.length - 1);
    else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } // close the list, not the whole dialog
      setOpen(false);
      button.current?.focus({ preventScroll: true });
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span id={labelId} className="text-[0.8125rem] font-medium text-zinc-700"><Bi en="Category" hi="श्रेणी" inline /></span>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); } }}
        className={cx(
          inputClass,
          'relative flex min-h-12 cursor-pointer items-center gap-2.5 py-1.5 pr-10 text-left focus-visible:border-indigo-500 focus-visible:ring-4 focus-visible:ring-indigo-500/15',
          open && 'border-indigo-500 ring-4 ring-indigo-500/15',
        )}
      >
        <span className={cx('size-2.5 shrink-0 rounded-full', TONE[categoryTone(c.id)].dot)} />
        <span className="flex min-w-0 flex-col leading-tight">
          <span lang="hi" className="truncate font-medium text-zinc-900">{c.hi}</span>
          <span className="truncate text-xs text-zinc-500">{c.label}</span>
        </span>
        <Icon name="chevronDown" size={16} className={cx('absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <m.div
            key="list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="overflow-hidden"
          >
            <div
              ref={list}
              id={listId}
              role="listbox"
              aria-labelledby={labelId}
              onKeyDown={onListKey}
              className="grid scroll-mb-28 grid-cols-2 gap-1 rounded-2xl bg-zinc-50 p-1 ring-1 ring-inset ring-black/[0.05]"
            >
              {categories.map((x) => {
                const on = x.id === c.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    role="option"
                    aria-selected={on}
                    tabIndex={on ? 0 : -1}
                    onClick={() => pick(x.id)}
                    className={cx(
                      'flex min-h-12 min-w-0 items-center gap-2.5 rounded-xl px-3 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40',
                      on ? 'bg-white text-indigo-700 shadow-[0_1px_2px_rgb(16_24_40/0.06)] ring-1 ring-indigo-500/30' : 'text-zinc-800 hover:bg-white/80',
                    )}
                  >
                    <span className={cx('size-2 shrink-0 rounded-full', TONE[categoryTone(x.id)].dot)} />
                    <span className="flex min-w-0 flex-1 flex-col leading-tight">
                      <span lang="hi" className="font-medium">{x.hi}</span>
                      <span className={cx('text-xs', on ? 'text-indigo-500' : 'text-zinc-500')}>{x.label}</span>
                    </span>
                    {on && <Icon name="check" size={16} className="text-indigo-600" />}
                  </button>
                );
              })}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// The add / edit form, shown inside the expense modal (a bottom sheet on phones).
export default function ExpenseForm({ user, projectId, categories, parties, editing, onSaved, onCancel }) {
  const blank = () => ({ desc: '', amount: '', category: categories[0].id, date: today(), status: 'paid', party: '', phone: '', note: '' });
  const [form, setForm] = useState(blank);
  const [slow, setSlow] = useState(false);
  const [saving, setSaving] = useState(false);
  const amountRef = useRef(null);
  const descRef = useRef(null);

  useEffect(() => {
    if (!editing) return;
    setForm({
      desc: editing.desc || '', amount: String(editing.amount ?? ''), category: editing.category || 'other',
      date: editing.date || today(), status: editing.status || 'paid',
      party: editing.party || '', phone: editing.phone || '', note: editing.note || '',
    });
    setTimeout(() => descRef.current?.focus({ preventScroll: true }), 320);
  }, [editing]);

  // a new expense opens straight into the amount, ready to type
  useEffect(() => {
    if (editing) return;
    const t = setTimeout(() => amountRef.current?.focus({ preventScroll: true }), 280);
    return () => clearTimeout(t);
  }, [editing]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  function setParty(name) {
    const known = parties.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    setForm((f) => ({ ...f, party: name, phone: f.phone || known?.phone || '' }));
  }

  function cancel() { setForm(blank()); onCancel(); }

  async function save(e) {
    e.preventDefault();
    if (!form.desc.trim() || form.amount === '') return;
    const data = { ...form, desc: form.desc.trim(), party: form.party.trim(), phone: form.phone.trim(), note: form.note.trim(), amount: Number(form.amount) };
    setSaving(true);
    const timer = setTimeout(() => setSlow(true), 10000);
    try {
      if (editing) {
        const textChanged = data.desc !== editing.desc || data.party !== (editing.party || '') || data.note !== (editing.note || '');
        await updateDoc(expenseDoc(projectId, editing.id), {
          ...data, updated: Date.now(),
          ...(textChanged ? { translated: false, descHi: '', descEn: '', partyHi: '', noteHi: '' } : {}),
        });
        if (textChanged) translateExpense(projectId, editing.id, data).catch((err) => console.warn('Translation failed', err));
        setForm(blank());
        onSaved('edited', data);
      } else {
        const ref = await addDoc(expensesCol(projectId), { ...data, created: Date.now(), by: user.uid, byName: user.displayName, translated: false });
        translateExpense(projectId, ref.id, data).catch((err) => console.warn('Translation failed', err));
        setForm({ ...blank(), date: form.date });
        onSaved('added', data);
      }
    } catch (err) {
      toast.fail('खर्च सहेजा नहीं जा सका', err);
    } finally {
      clearTimeout(timer);
      setSlow(false);
      setSaving(false);
    }
  }

  const dateChip = (label, value) => {
    const on = form.date === value;
    return (
      <button
        type="button"
        onClick={() => set('date', value)}
        className={cx(
          'min-h-8 rounded-full px-3 text-xs font-medium transition-colors pointer-coarse:min-h-9',
          on ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70',
        )}
      >
        {label}
      </button>
    );
  };

  const statusButton = (value, icon, label, onClass) => {
    const on = form.status === value;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => set('status', value)}
        className={cx(
          'flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-[background-color,color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40',
          on ? onClass : 'text-zinc-500 hover:text-zinc-800',
        )}
      >
        <Icon name={icon} size={16} /> {label}
      </button>
    );
  };

  return (
    <form onSubmit={save} key={editing ? editing.id : 'new'} className="flex flex-col gap-4 px-5 pt-5 sm:px-6">

      <Field label={<Bi en="Amount" hi="राशि" inline />}>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl font-medium text-zinc-400">₹</span>
          <input
            ref={amountRef}
            id="expense-amount"
            className={cx(inputClass, 'num h-14 pl-10 text-2xl font-semibold tracking-tight sm:text-2xl')}
            type="number" inputMode="decimal" min="0" step="any" placeholder="0"
            value={form.amount} onChange={(e) => set('amount', e.target.value)} required
          />
        </div>
      </Field>

      <Field label={<Bi en="What for?" hi="किसलिए?" inline />}>
        <input id="expense-desc" ref={descRef} className={cx(inputClass, 'h-11')} value={form.desc} onChange={(e) => set('desc', e.target.value)} placeholder="जैसे 50 बोरी सीमेंट · e.g. 50 bags cement" required />
      </Field>

      <div className="flex flex-col gap-1.5">
        <span className="text-[0.8125rem] font-medium text-zinc-700"><Bi en="Status" hi="स्थिति" inline /></span>
        <div className="flex gap-1 rounded-2xl bg-black/[0.045] p-1" role="radiogroup" aria-label="Payment status">
          {statusButton('paid', 'check', <Bi en="Paid" hi="चुकाया" inline />, 'bg-white text-emerald-700 shadow-[0_1px_2px_rgb(16_24_40/0.08)] ring-1 ring-black/5')}
          {statusButton('pending', 'clock', <Bi en="Pending" hi="बाकी" inline />, 'bg-white text-amber-700 shadow-[0_1px_2px_rgb(16_24_40/0.08)] ring-1 ring-black/5')}
        </div>
      </div>

      <CategorySelect categories={categories} value={form.category} onChange={(v) => set('category', v)} />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
        <Field label={<Bi en="Date" hi="तारीख" inline />} className="sm:flex-1">
          <input className={cx(inputClass, 'h-11')} type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
        </Field>
        <div className="flex gap-1.5 sm:h-11 sm:items-center">
          {dateChip(<Bi en="Today" hi="आज" inline />, today())}
          {dateChip(<Bi en="Yesterday" hi="कल" inline />, yesterday())}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={<Bi en="Paid to" hi="किसको दिया" inline />} optional="optional">
          <input className={cx(inputClass, 'h-11')} value={form.party} onChange={(e) => setParty(e.target.value)} list="parties" placeholder="दुकान / व्यक्ति · Shop / person" />
        </Field>
        <Field label={<Bi en="Phone" hi="फ़ोन" inline />} optional="optional">
          <input className={cx(inputClass, 'num h-11')} type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98xxxxxx10" />
        </Field>
      </div>
      <datalist id="parties">{parties.map((p) => <option key={p.name} value={p.name} />)}</datalist>

      <Field label={<Bi en="Note" hi="नोट" inline />} optional="optional">
        <textarea className={cx(inputClass, 'min-h-20 resize-y py-2.5')} value={form.note} onChange={(e) => set('note', e.target.value)} rows={2} placeholder="बिल नंबर, मात्रा… · Bill no., quantity…" />
      </Field>

      {slow && (
        <p className="m-0 flex items-center gap-1.5 text-sm text-amber-700" role="status">
          <Icon name="alert" size={15} /> <Bi hi="सर्वर से संपर्क नहीं हो रहा" en="Not reaching the server. Check your connection." inline />
        </p>
      )}

      <div className="sticky bottom-0 -mx-5 mt-1 flex gap-2 border-t border-black/[0.06] bg-white/90 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 backdrop-blur sm:-mx-6 sm:px-6 sm:pb-6">
        {editing && (
          <Button size="lg" onClick={cancel}><Bi en="Cancel" hi="रद्द करें" inline /></Button>
        )}
        <Button type="submit" variant="primary" size="lg" className="flex-1" disabled={saving}>
          {saving ? <Spinner /> : <Icon name={editing ? 'check' : 'plus'} size={18} />}
          {editing ? <Bi en="Save changes" hi="बदलाव सहेजें" inline /> : <Bi en="Save expense" hi="खर्च सहेजें" inline />}
        </Button>
      </div>
    </form>
  );
}

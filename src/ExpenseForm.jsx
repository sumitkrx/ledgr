import { useEffect, useRef, useState } from 'react';
import Bi from './Bi';
import { addDoc, updateDoc } from 'firebase/firestore';
import { expenseDoc, expensesCol } from './firebase';
import { today, yesterday } from './utils';
import { translateExpense } from './translate';
import Icon from './Icon';

export default function ExpenseForm({ user, projectId, categories, parties, editing, open, onClose, onDone }) {
  const blank = () => ({ desc: '', amount: '', category: categories[0].id, date: today(), status: 'paid', party: '', phone: '', note: '' });
  const [form, setForm] = useState(blank);
  const [status, setStatus] = useState(null); // { tone: 'ok' | 'err' | 'info', text }
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
  const descRef = useRef(null);

  useEffect(() => {
    if (!editing) return;
    setForm({
      desc: editing.desc || '', amount: String(editing.amount ?? ''), category: editing.category || 'other',
      date: editing.date || today(), status: editing.status || 'paid',
      party: editing.party || '', phone: editing.phone || '', note: editing.note || '',
    });
    setStatus(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => descRef.current?.focus({ preventScroll: true }), 320);
  }, [editing]);

  // success messages fade away on their own
  useEffect(() => {
    if (status?.tone !== 'ok') return;
    const t = setTimeout(() => setStatus(null), 3500);
    return () => clearTimeout(t);
  }, [status]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  function setParty(name) {
    const known = parties.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    setForm((f) => ({ ...f, party: name, phone: f.phone || known?.phone || '' }));
  }

  function cancel() { setForm(blank()); setStatus(null); onDone(); }
  function close() { if (editing) setForm(blank()); setStatus(null); onClose(); }

  async function save(e) {
    e.preventDefault();
    if (!form.desc.trim() || form.amount === '') return;
    const data = { ...form, desc: form.desc.trim(), party: form.party.trim(), phone: form.phone.trim(), note: form.note.trim(), amount: Number(form.amount) };
    setStatus({ tone: 'info', text: 'सहेजा जा रहा है… · Saving…' });
    setSaving(true);
    const timer = setTimeout(() => setStatus({ tone: 'err', text: 'सर्वर से संपर्क नहीं हो रहा · Not reaching the server. Check your connection.' }), 10000);
    try {
      if (editing) {
        const textChanged = data.desc !== editing.desc || data.party !== (editing.party || '') || data.note !== (editing.note || '');
        await updateDoc(expenseDoc(projectId, editing.id), {
          ...data, updated: Date.now(),
          ...(textChanged ? { translated: false, descHi: '', descEn: '', partyHi: '', noteHi: '' } : {}),
        });
        if (textChanged) translateExpense(projectId, editing.id, data).catch((err) => console.warn('Translation failed', err));
        setStatus({ tone: 'ok', text: 'बदलाव सहेजे गए · Changes saved' });
        setForm(blank());
        onDone();
      } else {
        const ref = await addDoc(expensesCol(projectId), { ...data, created: Date.now(), by: user.uid, byName: user.displayName, translated: false });
        translateExpense(projectId, ref.id, data).catch((err) => console.warn('Translation failed', err));
        setStatus({ tone: 'ok', text: 'सहेजा गया · Saved · adding Hindi…' });
        setForm({ ...blank(), date: form.date });
        descRef.current?.focus({ preventScroll: true });
      }
    } catch (err) {
      setStatus({ tone: 'err', text: err.code + ': ' + err.message });
    } finally {
      clearTimeout(timer);
      setSaving(false);
    }
  }

  const dateChip = (label, value) => (
    <button type="button" className={'chip-btn' + (form.date === value ? ' on' : '')} onClick={() => set('date', value)}>{label}</button>
  );

  return (
    <aside className={'form-panel' + (open ? ' open' : '')} aria-label={editing ? 'Edit expense' : 'Add expense'}>
      <form ref={formRef} onSubmit={save} key={editing ? editing.id : 'new'} className={'card form-card' + (editing ? ' editing' : '')}>
        <span className="sheet-handle" />
        <div className="form-head">
          <div>
            <h2>{editing ? <Bi en="Edit expense" hi="खर्च बदलें" /> : <Bi en="Add expense" hi="खर्च जोड़ें" />}</h2>
            {editing && <span className="muted small">Changing “{editing.desc}”</span>}
          </div>
          <button type="button" className="btn btn-ghost icon-btn sheet-close" onClick={close} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="stack">
          <label className="field">
            <span className="field-label"><Bi en="Amount" hi="राशि" /></span>
            <div className="input-affix amount">
              <span className="affix">₹</span>
              <input
                className="input input-amount" type="number" inputMode="decimal" min="0" step="any" placeholder="0"
                value={form.amount} onChange={(e) => set('amount', e.target.value)} required
              />
            </div>
          </label>

          <label className="field">
            <span className="field-label"><Bi en="What for?" hi="किसलिए?" /></span>
            <input id="expense-desc" ref={descRef} className="input" value={form.desc} onChange={(e) => set('desc', e.target.value)} placeholder="जैसे 50 बोरी सीमेंट · e.g. 50 bags cement" required />
          </label>

          <div className="field" role="radiogroup" aria-label="Payment status">
            <span className="field-label"><Bi en="Status" hi="स्थिति" /></span>
            <div className="segmented block status">
              <button type="button" role="radio" aria-checked={form.status === 'paid'} className={form.status === 'paid' ? 'on paid' : ''} onClick={() => set('status', 'paid')}>
                <Icon name="check" size={16} /> <Bi en="Paid" hi="चुकाया" />
              </button>
              <button type="button" role="radio" aria-checked={form.status === 'pending'} className={form.status === 'pending' ? 'on pending' : ''} onClick={() => set('status', 'pending')}>
                <Icon name="clock" size={16} /> <Bi en="Pending" hi="बाकी" />
              </button>
            </div>
          </div>

          <div className="row">
            <label className="field">
              <span className="field-label"><Bi en="Category" hi="श्रेणी" /></span>
              <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.hi} · {c.label}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label"><Bi en="Date" hi="तारीख" /></span>
              <input className="input" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
            </label>
          </div>
          <div className="chips" style={{ marginTop: -6 }}>
            {dateChip(<Bi en="Today" hi="आज" inline />, today())}
            {dateChip(<Bi en="Yesterday" hi="कल" inline />, yesterday())}
          </div>

          <div className="row wrap-sm">
            <label className="field">
              <span className="field-label"><Bi en="Paid to" hi="किसको दिया" /> <span className="opt"><Bi en="optional" hi="वैकल्पिक" /></span></span>
              <input className="input" value={form.party} onChange={(e) => setParty(e.target.value)} list="parties" placeholder="दुकान / व्यक्ति · Shop / person" />
            </label>
            <label className="field">
              <span className="field-label"><Bi en="Phone" hi="फ़ोन" /> <span className="opt"><Bi en="optional" hi="वैकल्पिक" /></span></span>
              <input className="input" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98xxxxxx10" />
            </label>
          </div>
          <datalist id="parties">{parties.map((p) => <option key={p.name} value={p.name} />)}</datalist>

          <label className="field">
            <span className="field-label"><Bi en="Note" hi="नोट" /> <span className="opt"><Bi en="optional" hi="वैकल्पिक" /></span></span>
            <textarea className="input" value={form.note} onChange={(e) => set('note', e.target.value)} rows={2} placeholder="बिल नंबर, मात्रा, कुछ भी याद रखने लायक · Bill no., quantity…" />
          </label>

          <div className="form-actions">
            {editing && <button type="button" className="btn btn-lg" onClick={cancel}><Bi en="Cancel" hi="रद्द करें" /></button>}
            <button className="btn btn-primary btn-lg" disabled={saving}>
              {saving ? <span className="spinner sm on-dark" /> : <Icon name={editing ? 'check' : 'plus'} size={18} />} {editing ? <Bi en="Save changes" hi="बदलाव सहेजें" /> : <Bi en="Save expense" hi="खर्च सहेजें" />}
            </button>
          </div>
        </div>

        <p key={status?.text || 'none'} className={'form-status ' + (status?.tone || '')} role="status" aria-live="polite">
          {status?.tone === 'ok' && <span className="check-pop"><Icon name="check" size={14} /></span>}
          {status?.tone === 'info' && <span className="spinner sm" />}
          {status?.tone === 'err' && <Icon name="alert" size={16} />}
          {status?.text}
        </p>
      </form>
    </aside>
  );
}

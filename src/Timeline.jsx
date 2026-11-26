import { useState } from 'react';
import Bi, { BiText } from './Bi';
import { deleteDoc, updateDoc } from 'firebase/firestore';
import { expenseDoc } from './firebase';
import { translateExpense } from './translate';
import { categoryHi, categoryLabel, categoryTone, dayTitle, inr } from './utils';
import Icon from './Icon';

// Hindi version first (if we have one), then the other versions that differ from it
function hindiFirst(hi, ...others) {
  const main = (hi || others[0] || '').trim();
  const rest = [...new Set(others.map((t) => (t || '').trim()))].filter((t) => t && t !== main);
  return [main, rest];
}

export default function Timeline({ list, projectId, canEdit, onEdit, filtered, onAdd }) {
  const [leaving, setLeaving] = useState({}); // ids playing their delete animation

  if (!list.length) {
    return (
      <div className="card empty">
        <div className="empty-icon"><Icon name={filtered ? 'search' : 'wallet'} size={26} /></div>
        <h3>{filtered ? <Bi en="Nothing matches" hi="कुछ नहीं मिला" /> : <Bi en="No expenses yet" hi="अभी कोई खर्च नहीं" />}</h3>
        {filtered
          ? <BiText hi="कोई और खोज या फ़िल्टर आज़माएँ" en="Try a different search or filter." />
          : <BiText hi="खाता शुरू करने के लिए पहला खर्च जोड़ें" en="Add your first expense to start the khata." />}
        {!filtered && onAdd && (
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={onAdd}>
            <Icon name="plus" size={18} /> <Bi en="Add expense" hi="खर्च जोड़ें" inline />
          </button>
        )}
      </div>
    );
  }

  const byDay = {};
  for (const x of list) (byDay[x.date] ||= []).push(x);
  const days = Object.keys(byDay).sort().reverse();

  const toggle = (x) => updateDoc(expenseDoc(projectId, x.id), { status: x.status === 'paid' ? 'pending' : 'paid' });
  const remove = (x) => {
    if (!window.confirm(`"${x.desc}" हटाएँ? यह वापस नहीं होगा।\nDelete "${x.desc}"? This can't be undone.`)) return;
    setLeaving((l) => ({ ...l, [x.id]: true }));
    setTimeout(() => {
      deleteDoc(expenseDoc(projectId, x.id)).catch((err) => {
        console.warn(err);
        setLeaving((l) => ({ ...l, [x.id]: false }));
      });
    }, 260);
  };

  return days.map((day, dayIndex) => {
    const items = byDay[day];
    const dayTotal = items.reduce((s, x) => s + x.amount, 0);
    const dayPending = items.filter((x) => x.status === 'pending').reduce((s, x) => s + x.amount, 0);
    const [first, rest] = dayTitle(day).split(' · ');
    const firstHi = { Today: 'आज', Yesterday: 'कल' }[first];
    return (
      <section key={day} className="day" style={{ '--i': Math.min(dayIndex, 6) }}>
        <header className="day-head">
          <h3>{firstHi ? <Bi en={first} hi={firstHi} inline /> : first}{rest && <span className="faint"> · {rest}</span>}</h3>
          <span className="day-total">
            {dayPending > 0 && <span className="pending-text"><Bi hi={`${inr(dayPending)} बाकी`} en="pending" inline /> · </span>}
            {inr(dayTotal)}
          </span>
        </header>
        <div className="card entries">
          {items.map((x, i) => {
            const statusLabel = x.status === 'paid' ? <Bi en="Paid" hi="चुकाया" inline /> : <Bi en="Pending" hi="बाकी" inline />;
            const [title, alts] = hindiFirst(x.descHi, x.desc, x.descEn);
            const [party, partyAlts] = hindiFirst(x.partyHi, x.party);
            const [note, noteAlts] = hindiFirst(x.noteHi, x.note);
            return (
              <article key={x.id} className={'expense' + (leaving[x.id] ? ' leaving' : '')} style={{ '--j': Math.min(i, 8) }}>
                <div>
                  <div className="expense-title" lang={x.descHi ? 'hi' : undefined}>{title}</div>
                  {alts.map((t) => <div key={t} className="expense-alt">{t}</div>)}
                </div>
                <div className="expense-right">
                  <span className="amount">{inr(x.amount)}</span>
                  {canEdit
                    ? <button className={'badge ' + x.status} onClick={() => toggle(x)} title={x.status === 'paid' ? 'बाकी करें · Mark as pending' : 'चुकाया करें · Mark as paid'}><span className="dot" />{statusLabel}</button>
                    : <span className={'badge ' + x.status}><span className="dot" />{statusLabel}</span>}
                </div>

                <div className="meta">
                  <span className={'tag tone-' + categoryTone(x.category)}><Bi en={categoryLabel(x.category)} hi={categoryHi(x.category)} inline /></span>
                  {x.party && (
                    <span className="meta-item">
                      <Icon name="user" size={14} /> <span lang={x.partyHi ? 'hi' : undefined}>{party}</span>
                      {partyAlts.map((t) => <span key={t} className="faint"> · {t}</span>)}
                    </span>
                  )}
                  {x.phone && <a className="meta-item" href={'tel:' + x.phone}><Icon name="phone" size={14} /> {x.phone}</a>}
                </div>

                {x.note && (
                  <p className="note">
                    <span lang={x.noteHi ? 'hi' : undefined}>{note}</span>
                    {noteAlts.map((t) => <span key={t} className="note-alt">{t}</span>)}
                  </p>
                )}

                <div className="expense-foot">
                  <small className="faint"><Bi hi={`${x.byName || 'किसी'} द्वारा जोड़ा`} en={`Added by ${x.byName || 'someone'}`} inline /></small>
                  {canEdit && (
                    <span className="expense-actions">
                      {!x.translated && <TranslateButton projectId={projectId} x={x} />}
                      <button className="btn btn-ghost btn-sm" onClick={() => onEdit(x)} aria-label={`Edit ${x.desc}`}>
                        <Icon name="edit" size={15} /><span className="hide-sm"><Bi en="Edit" hi="बदलें" inline /></span>
                      </button>
                      <button className="btn btn-ghost btn-sm btn-danger" onClick={() => remove(x)} aria-label={`Delete ${x.desc}`}>
                        <Icon name="trash" size={15} /><span className="hide-sm"><Bi en="Delete" hi="हटाएँ" inline /></span>
                      </button>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  });
}

function TranslateButton({ projectId, x }) {
  const [state, setState] = useState('idle');
  async function run() {
    setState('busy');
    try { await translateExpense(projectId, x.id, x); }
    catch (err) { console.warn(err); setState('failed'); }
  }
  if (state === 'busy') return <span className="btn btn-ghost btn-sm" aria-live="polite"><span className="spinner sm" /> <Bi hi="अनुवाद हो रहा है" en="Translating" inline /></span>;
  return (
    <button className="btn btn-ghost btn-sm" onClick={run} title="हिंदी / English अनुवाद जोड़ें">
      <Icon name="translate" size={15} /> {state === 'failed' ? <Bi hi="फिर से हिंदी" en="Retry" inline /> : 'हिंदी'}
    </button>
  );
}

import { useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import Bi, { BiText } from './Bi';
import { deleteDoc, setDoc, updateDoc } from 'firebase/firestore';
import { expenseDoc } from './firebase';
import { translateExpense } from './translate';
import { categoryHi, categoryLabel, categoryTone, dayTitle, inr } from './utils';
import Icon from './Icon';
import { toast } from './notify';
import { Badge, Button, Dot, EmptyState, IconButton, Spinner } from './ui';
import { cx, EASE, TONE } from './tokens';

// Hindi version first (if we have one), then the other versions that differ from it
function hindiFirst(hi, ...others) {
  const main = (hi || others[0] || '').trim();
  const rest = [...new Set(others.map((t) => (t || '').trim()))].filter((t) => t && t !== main);
  return [main, rest];
}

export default function Timeline({ list, projectId, canEdit, onEdit, filtered, onAdd }) {
  if (!list.length) {
    return (
      <EmptyState
        icon={filtered ? 'search' : 'wallet'}
        title={filtered ? <Bi en="Nothing matches" hi="कुछ नहीं मिला" /> : <Bi en="No expenses yet" hi="अभी कोई खर्च नहीं" />}
        text={filtered
          ? <BiText hi="कोई और खोज या फ़िल्टर आज़माएँ" en="Try a different search or filter." />
          : <BiText hi="खाता शुरू करने के लिए पहला खर्च जोड़ें" en="Add your first expense to start the khata." />}
        action={!filtered && onAdd && (
          <Button variant="primary" className="mt-2" onClick={onAdd}>
            <Icon name="plus" size={16} /> <Bi en="Add expense" hi="खर्च जोड़ें" inline />
          </Button>
        )}
      />
    );
  }

  const byDay = {};
  for (const x of list) (byDay[x.date] ||= []).push(x);
  const days = Object.keys(byDay).sort().reverse();

  const setStatus = (x, status) => updateDoc(expenseDoc(projectId, x.id), { status });
  const toggle = (x) => {
    const next = x.status === 'paid' ? 'pending' : 'paid';
    setStatus(x, next).then(
      () => toast.success(
        next === 'paid' ? 'चुकाया किया' : 'बाकी किया',
        `“${x.desc}” marked as ${next}`,
        { action: { hi: 'वापस', en: 'Undo', onClick: () => setStatus(x, x.status).catch((err) => toast.fail('वापस नहीं हो सका', err)) } },
      ),
      (err) => toast.fail('स्थिति नहीं बदली', err),
    );
  };

  // delete right away, with an Undo in the toast instead of a confirm dialog
  const remove = (x) => {
    const data = { ...x };
    delete data.id;
    deleteDoc(expenseDoc(projectId, x.id)).then(
      () => toast.info(`“${x.desc}” हटाया गया`, `Deleted · ${inr(x.amount)}`, {
        action: {
          hi: 'वापस',
          en: 'Undo',
          onClick: () => setDoc(expenseDoc(projectId, x.id), data).then(
            () => toast.success('एंट्री वापस आ गई', 'Entry restored'),
            (err) => toast.fail('वापस नहीं हो सका', err),
          ),
        },
      }),
      (err) => toast.fail('हटाया नहीं जा सका', err),
    );
  };

  return (
    <div className="flex flex-col gap-8">
      {days.map((day) => {
        const items = byDay[day];
        const dayTotal = items.reduce((s, x) => s + x.amount, 0);
        const dayPending = items.filter((x) => x.status === 'pending').reduce((s, x) => s + x.amount, 0);
        const [first, rest] = dayTitle(day).split(' · ');
        const firstHi = { Today: 'आज', Yesterday: 'कल' }[first];
        return (
          <section key={day}>
            <header className="sticky top-14 z-10 -mx-2 mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 rounded-xl bg-canvas/85 px-2 py-2 backdrop-blur-md">
              <h3 className="text-sm font-semibold text-zinc-900">
                {firstHi ? <Bi en={first} hi={firstHi} inline /> : first}
                {rest && <span className="font-normal text-zinc-400"> · {rest}</span>}
              </h3>
              <span className="num text-sm font-semibold text-zinc-900">
                {dayPending > 0 && <span className="mr-2 text-xs font-medium text-amber-700">{inr(dayPending)} <Bi hi="बाकी" en="pending" inline /></span>}
                {inr(dayTotal)}
              </span>
            </header>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence initial={false} mode="popLayout">
                {items.map((x, i) => (
                  <ExpenseTile
                    key={x.id}
                    x={x}
                    span={i === 0 ? firstSpan(items.length) : ''}
                    canEdit={canEdit}
                    projectId={projectId}
                    onToggle={() => toggle(x)}
                    onEdit={() => onEdit(x)}
                    onRemove={() => remove(x)}
                  />
                ))}
              </AnimatePresence>
            </div>
          </section>
        );
      })}
    </div>
  );
}

// The first tile of a day stretches so every row is full: 2 columns on tablets, 3 on desktop.
function firstSpan(n) {
  const two = n % 2 === 1 ? 'md:col-span-2' : '';
  const three = { 1: 'lg:col-span-3', 2: 'lg:col-span-2', 0: 'lg:col-span-1' }[n % 3];
  return cx(two, three);
}

// one expense = one tile
function ExpenseTile({ x, span, canEdit, projectId, onToggle, onEdit, onRemove, ref }) {
  const [title, alts] = hindiFirst(x.descHi, x.desc, x.descEn);
  const [party, partyAlts] = hindiFirst(x.partyHi, x.party);
  const [note, noteAlts] = hindiFirst(x.noteHi, x.note);
  const pending = x.status === 'pending';
  const wide = span.includes('lg:col-span-2') || span.includes('lg:col-span-3');
  const statusLabel = pending ? <Bi en="Pending" hi="बाकी" inline /> : <Bi en="Paid" hi="चुकाया" inline />;
  const statusDot = <Dot className={pending ? 'bg-amber-500' : 'bg-emerald-500'} />;

  return (
    <m.article
      ref={ref}
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ duration: 0.3, ease: EASE }}
      className={cx(
        'tile-surface group flex min-w-0 flex-col gap-3 rounded-2xl p-4 transition-[border-color,box-shadow] duration-200 hover:border-black/[0.12] hover:shadow-[inset_0_1px_0_#fff,0_8px_24px_-14px_rgb(16_24_40/0.2)] sm:p-5',
        span,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-zinc-500">
          <Dot className={cx('size-2', TONE[categoryTone(x.category)].dot)} />
          <span className="truncate"><Bi en={categoryLabel(x.category)} hi={categoryHi(x.category)} inline /></span>
        </span>
        {canEdit ? (
          <Badge as="button" type="button" tone={x.status} onClick={onToggle} title={pending ? 'चुकाया करें · Mark as paid' : 'बाकी करें · Mark as pending'}>
            {statusDot}{statusLabel}
          </Badge>
        ) : (
          <Badge tone={x.status}>{statusDot}{statusLabel}</Badge>
        )}
      </div>

      <div className="flex items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <div lang={x.descHi ? 'hi' : undefined} className={cx('font-medium leading-snug text-zinc-950', wide ? 'text-lg' : 'text-[0.9375rem]')}>{title}</div>
          {alts.map((t) => <div key={t} className="text-sm leading-snug text-zinc-500">{t}</div>)}
        </div>
        <span className={cx('num shrink-0 font-semibold leading-tight tracking-tight', wide ? 'text-2xl' : 'text-xl', pending ? 'text-amber-700' : 'text-zinc-950')}>
          {inr(x.amount)}
        </span>
      </div>

      {(x.party || x.phone) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-500">
          {x.party && (
            <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
              <Icon name="user" size={14} className="text-zinc-400" /> <span lang={x.partyHi ? 'hi' : undefined}>{party}</span>
              {partyAlts.map((t) => <span key={t} className="text-zinc-400">· {t}</span>)}
            </span>
          )}
          {x.phone && (
            <a className="num inline-flex items-center gap-1.5 text-zinc-500 no-underline hover:text-indigo-600" href={'tel:' + x.phone}>
              <Icon name="phone" size={14} className="text-zinc-400" /> {x.phone}
            </a>
          )}
        </div>
      )}

      {x.note && (
        <p className="m-0 rounded-xl bg-zinc-50 px-3 py-2 text-sm text-zinc-600 ring-1 ring-inset ring-black/[0.04]">
          <span lang={x.noteHi ? 'hi' : undefined}>{note}</span>
          {noteAlts.map((t) => <span key={t} className="mt-0.5 block text-xs text-zinc-400">{t}</span>)}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-black/[0.05] pt-3">
        <small className="min-w-0 text-xs text-zinc-400"><Bi hi={`${x.byName || 'किसी'} द्वारा जोड़ा`} en={`Added by ${x.byName || 'someone'}`} inline /></small>
        {canEdit && (
          <span className="-mr-1.5 ml-auto flex items-center gap-0.5 transition-opacity lg:opacity-60 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
            {!x.translated && <TranslateButton projectId={projectId} x={x} />}
            <IconButton icon="edit" label={`Edit ${x.desc}`} size={15} onClick={onEdit} />
            <IconButton icon="trash" label={`Delete ${x.desc}`} size={15} variant="danger" onClick={onRemove} />
          </span>
        )}
      </div>
    </m.article>
  );
}

function TranslateButton({ projectId, x }) {
  const [state, setState] = useState('idle');
  async function run() {
    setState('busy');
    try { await translateExpense(projectId, x.id, x); }
    catch (err) { console.warn(err); setState('failed'); toast.fail('अनुवाद नहीं हो सका', err); }
  }
  if (state === 'busy') {
    return <span className="inline-flex h-9 items-center gap-1.5 px-2 text-xs text-zinc-500" aria-live="polite"><Spinner className="size-3.5" /> <Bi hi="अनुवाद" en="Translating" inline /></span>;
  }
  return (
    <Button variant="ghost" size="sm" className="px-2.5 text-xs" onClick={run} title="हिंदी / English अनुवाद जोड़ें">
      <Icon name="translate" size={15} /> {state === 'failed' ? <Bi hi="फिर से" en="Retry" inline /> : <span lang="hi">हिंदी</span>}
    </Button>
  );
}

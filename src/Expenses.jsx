import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import Bi, { BiTool, TOOL_BUTTON } from "./Bi";
import useCountUp from "./useCountUp";
import ExpenseForm from "./ExpenseForm";
import Timeline from "./Timeline";
import Parties from "./Parties";
import CsvImport from "./CsvImport";
import { downloadFile, fileName, toCSV } from "./csv";
import { printTimeline } from "./report";
import Icon from "./Icon";
import { toast } from "./notify";
import { onSnapshot, orderBy, query } from "firebase/firestore";
import { expensesCol } from "./firebase";
import { categoriesFor, categoryHi, categoryLabel, categoryTone, inr, isoDate, today } from "./utils";
import { Badge, Button, Dialog, Segmented, Skeleton, StatLabel, Tile } from "./ui";
import { cx, EASE, inputClass, TONE } from "./tokens";

/*
  Project bento (12 cols desktop · 6 tablet · 2 phone):
  ┌──────── total spent (6×2) ────────┐┌─ paid (3) ─┐┌─ pending (3) ─┐
  │                                    │├─ today (3) ┤├─ pay next (3) ┤
  ├──────────────── where the money went (12) ─────────────────────────┤
  ├─ add expense (4, sticky) ─┐┌──────── timeline / parties (8) ───────┤
*/
export default function Expenses({ user, project, role }) {
  const canEdit = role === "owner" || role === "editor";
  const [list, setList] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // the entry being edited, or null
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // 'all' | 'paid' | 'pending'
  const [tab, setTab] = useState("timeline"); // 'timeline' | 'parties'
  const [sheetOpen, setSheetOpen] = useState(false); // add/edit form: a modal on desktop, a bottom sheet on phones

  useEffect(() => {
    const q = query(expensesCol(project.id), orderBy("created", "desc"));
    return onSnapshot(
      q,
      (snap) => {
        setList(
          snap.docs.map((d) => {
            const x = { id: d.id, ...d.data() };
            return {
              ...x,
              date: x.date || isoDate(new Date(x.created)),
              status: x.status || "paid",
            };
          }),
        );
        setLoaded(true);
      },
      (e) => { setError(e); setLoaded(true); },
    );
  }, [project.id]);

  const parties = useMemo(() => {
    const map = {};
    for (const x of [...list].reverse())
      if (x.party)
        map[x.party.toLowerCase()] = {
          name: x.party,
          phone: x.phone || map[x.party.toLowerCase()]?.phone,
        };
    return Object.values(map);
  }, [list]);

  // what the timeline / parties table shows after search + filter
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter(
      (x) =>
        (filter === "all" || x.status === filter) &&
        (!q ||
          [x.desc, x.descHi, x.descEn, x.party, x.partyHi, x.phone, x.note, x.noteHi, categoryLabel(x.category)]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );
  }, [list, search, filter]);

  const shownParties = useMemo(
    () => new Set(shown.map((x) => x.party?.trim().toLowerCase() || "(no name)")).size,
    [shown],
  );

  // totals at the top always use ALL entries, not just the filtered ones
  const sum = (items) => items.reduce((s, x) => s + x.amount, 0);
  const total = sum(list);
  const paid = sum(list.filter((x) => x.status === "paid"));
  const pendingCount = list.filter((x) => x.status === "pending").length;
  const todayList = list.filter((x) => x.date === today());
  const todayTotal = sum(todayList);
  const paidPct = total > 0 ? (paid / total) * 100 : 0;

  // spend per category (biggest first) and the party you owe the most
  const cats = useMemo(() => {
    const mp = {};
    for (const x of list) mp[x.category || "other"] = (mp[x.category || "other"] || 0) + x.amount;
    return Object.entries(mp).filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]);
  }, [list]);

  const payNext = useMemo(() => {
    const mp = {};
    for (const x of list) {
      if (x.status !== "pending") continue;
      const name = x.party?.trim() || "(no name)";
      const p = (mp[name.toLowerCase()] ||= { name, amount: 0, count: 0 });
      p.amount += x.amount;
      p.count += 1;
    }
    return Object.values(mp).sort((a, b) => b.amount - a.amount)[0] || null;
  }, [list]);

  function pickCategory(id) {
    setSearch(categoryLabel(id));
    setFilter("all");
    setTab("timeline");
  }

  // tapping a party name: show only their entries on the timeline
  function pickParty(name) {
    setSearch(name === "(no name)" ? "" : name);
    setTab("timeline");
  }

  function startEdit(x) {
    setEditing(x);
    setSheetOpen(true);
  }

  function openAdd() {
    setEditing(null);
    setSheetOpen(true);
  }

  // keyboard: "N" opens a new expense (not while typing or with another dialog open)
  useEffect(() => {
    if (!canEdit) return;
    const onKey = (e) => {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (document.querySelector("[role=dialog]")) return;
      e.preventDefault();
      setEditing(null);
      setSheetOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEdit]);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    setEditing(null);
  }, []);

  // saved from the form: close the sheet and confirm with a toast
  function saved(kind, data) {
    closeSheet();
    if (kind === "edited") {
      toast.success("बदलाव सहेजे गए", "Changes saved");
      return;
    }
    toast.success(`${inr(data.amount)} जोड़ा गया`, `Added “${data.desc}” · adding Hindi…`, {
      action: { hi: "एक और", en: "Add another", onClick: openAdd },
    });
  }

  const filtered = search.trim() !== "" || filter !== "all";

  // CSV = every entry (a full backup that can be uploaded again); PDF = what the timeline shows now
  function exportCSV() {
    downloadFile(fileName(project.name, "csv"), toCSV([{ project, expenses: list }]));
    toast.success("CSV डाउनलोड हुई", `${list.length} entries exported`);
  }
  function exportPDF() {
    const parts = [];
    if (filter !== "all") parts.push(filter === "paid" ? "Paid only" : "Pending only");
    if (search.trim()) parts.push(`Search: “${search.trim()}”`);
    const ok = printTimeline({ project, list: shown, filterLabel: parts.join(" · ") || "All entries", user });
    if (!ok) toast.error("पॉप-अप रुक गया", "Allow pop-ups for this site to save the PDF");
  }
  const formProps = {
    user,
    projectId: project.id,
    categories: categoriesFor(project.type),
    parties,
    editing,
    onSaved: saved,
    onCancel: closeSheet,
  };

  return (
    <>
      {/* ---------- stats bento ---------- */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5">
        <Tile className="col-span-2 flex flex-col justify-between gap-8 p-6 sm:p-7 md:col-span-6 lg:row-span-2">
          <div className="flex items-center justify-between gap-3">
            <StatLabel icon="wallet"><Bi en="Total spent" hi="कुल खर्च" inline /></StatLabel>
            <Badge><Bi hi={`${list.length} एंट्री`} en="entries" inline /></Badge>
          </div>
          <div>
            <CountUp value={total} className="block text-[clamp(2rem,11vw,2.75rem)] font-semibold leading-none tracking-tight text-zinc-950 sm:text-6xl" />
            <p className="mt-3 text-sm text-zinc-500">
              <span className="num font-medium text-zinc-900">{Math.round(paidPct)}%</span> <Bi hi="चुकाया जा चुका" en="already paid" inline />
            </p>
          </div>
          <SplitBar paidPct={paidPct} hasData={total > 0} />
        </Tile>

        <StatTile index={1} dot="bg-emerald-500" label={<Bi en="Paid" hi="चुकाया" inline />} value={paid}
          hint={<Bi hi={`${list.length - pendingCount} एंट्री`} en="entries" inline />} />
        <StatTile index={2} dot="bg-amber-500" label={<Bi en="Pending" hi="बाकी" inline />} value={total - paid}
          hint={pendingCount ? <Bi hi={`${pendingCount} चुकाना बाकी`} en="to settle" inline /> : <Bi hi="सब चुकता" en="All settled" inline />} />
        <StatTile index={3} icon="calendar" label={<Bi en="Today" hi="आज" inline />} value={todayTotal}
          hint={<Bi hi={`${todayList.length} एंट्री`} en={todayList.length === 1 ? "entry" : "entries"} inline />} />
        <PayNextTile index={4} payNext={payNext} onPick={pickParty} />

        <CategoriesTile index={5} cats={cats} total={total} onPick={pickCategory} />
      </div>

      {error && (
        <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-600/15">
          <Icon name="error" size={16} className="mt-0.5" /><div><b>{error.code}</b> {error.message}</div>
        </div>
      )}

      {/* ---------- timeline / parties ---------- */}
      <div className="mt-8">
        <section className="min-w-0">
          <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative order-first sm:order-none sm:min-w-48 sm:flex-1">
              <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                className={cx(inputClass, "h-11 pl-10 pr-10")}
                type="search"
                placeholder="खोजें… / Search entries…"
                aria-label="Search entries"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:bg-black/[0.05] hover:text-zinc-700">
                  <Icon name="x" size={15} />
                </button>
              )}
            </div>
            <Segmented
              label="View"
              value={tab}
              onChange={setTab}
              className="w-full sm:order-first sm:w-auto"
              options={[
                { value: "timeline", label: <><Icon name="list" size={15} /> <Bi en="Timeline" hi="रोज़नामचा" inline="sm" /> <Count n={shown.length} /></> },
                { value: "parties", label: <><Icon name="users" size={15} /> <Bi en="Parties" hi="पार्टियाँ" inline="sm" /> <Count n={shown.length ? shownParties : 0} /></> },
              ]}
            />
            <Segmented
              role="group"
              label="Filter by status"
              value={filter}
              onChange={setFilter}
              className="w-full sm:w-auto"
              options={[
                { value: "all", label: <Bi en="All" hi="सभी" inline="sm" /> },
                { value: "pending", label: <Bi en="Pending" hi="बाकी" inline="sm" /> },
                { value: "paid", label: <Bi en="Paid" hi="चुकाया" inline="sm" /> },
              ]}
            />
            {canEdit && (
              <div className="hidden lg:block">
                <Button variant="primary" onClick={openAdd} title="खर्च जोड़ें · Add expense (N)">
                  <Icon name="plus" size={17} /> <Bi en="Add expense" hi="खर्च जोड़ें" inline />
                  <kbd className="ml-1 rounded-md bg-white/15 px-1.5 font-sans text-[0.6875rem] font-semibold leading-5 text-white/80">N</kbd>
                </Button>
              </div>
            )}
          </div>

          {loaded && (
            <div className="-mt-1 mb-5 grid auto-cols-fr grid-flow-col gap-2 sm:flex sm:flex-wrap sm:items-center">
              <Button size="sm" variant="ghost" className={TOOL_BUTTON} onClick={exportPDF} disabled={!shown.length} title="रोज़नामचा PDF में सहेजें · Save the timeline as PDF">
                <Icon name="printer" size={16} /> <BiTool en={filtered ? "PDF (filtered)" : "PDF"} hi="PDF" shortEn={filtered ? "Filtered" : "Save"} />
              </Button>
              <Button size="sm" variant="ghost" className={TOOL_BUTTON} onClick={exportCSV} disabled={!list.length} title="सभी एंट्री CSV में · All entries as CSV">
                <Icon name="download" size={16} /> <BiTool en="Download CSV" hi="CSV डाउनलोड" short="डाउनलोड" shortEn="CSV" />
              </Button>
              {canEdit && <CsvImport user={user} project={project} existing={list} size="sm" variant="ghost" className={TOOL_BUTTON} compact />}
            </div>
          )}

          <m.div key={tab + filter} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }}>
            {!loaded ? (
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
              </div>
            ) : tab === "timeline" ? (
              <Timeline list={shown} projectId={project.id} canEdit={canEdit} onEdit={startEdit} filtered={list.length > 0} onAdd={canEdit ? openAdd : null} />
            ) : (
              <Parties list={shown} onPick={pickParty} />
            )}
          </m.div>

          {loaded && list.length > 0 && (
            <p className="mt-6 text-center text-sm text-zinc-500">
              {filtered
                ? <Bi hi={`${list.length} में से ${shown.length} एंट्री`} en={`Showing ${shown.length} of ${list.length}`} inline />
                : <Bi hi={`${list.length} एंट्री`} en="entries" inline />}
              {filtered && (
                <> · <button type="button" className="font-medium text-indigo-600 hover:underline" onClick={() => { setSearch(""); setFilter("all"); }}><Bi en="Clear filters" hi="फ़िल्टर हटाएँ" inline /></button></>
              )}
            </p>
          )}
        </section>
      </div>

      {/* ---------- phones & tablets: floating button (desktop uses the toolbar button) ---------- */}
      <AnimatePresence>
        {canEdit && !sheetOpen && (
          <m.button
            data-fab
            type="button"
            onClick={openAdd}
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 lg:hidden items-center gap-2 rounded-full bg-indigo-600 pl-4 pr-5 text-[0.9375rem] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_12px_28px_-8px_rgb(79_70_229/0.55)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30"
          >
            <Icon name="plus" size={20} strokeWidth={2.25} /> <Bi en="Add expense" hi="खर्च जोड़ें" inline />
          </m.button>
        )}
      </AnimatePresence>

      {/* ---------- add / edit: one modal for every screen size ---------- */}
      {canEdit && (
        <Dialog
          open={sheetOpen}
          onClose={closeSheet}
          title={editing ? <Bi en="Edit expense" hi="खर्च बदलें" /> : <Bi en="Add expense" hi="खर्च जोड़ें" />}
        >
          <ExpenseForm {...formProps} />
        </Dialog>
      )}
    </>
  );
}

const Count = ({ n }) => (
  <span className="num rounded-full bg-black/[0.06] px-1.5 text-[0.6875rem] font-semibold leading-5 text-zinc-500">{n}</span>
);

function CountUp({ value, className }) {
  const v = useCountUp(value);
  return <span className={cx("num", className)}>{inr(v)}</span>;
}

// paid (emerald) vs pending (amber), one hairline bar
function SplitBar({ paidPct, hasData }) {
  const v = useCountUp(paidPct, 900);
  return (
    <div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={Math.round(paidPct)} aria-valuemin={0} aria-valuemax={100} aria-label="चुकाया · paid">
        {hasData && (
          <>
            <span className="rounded-full bg-emerald-500" style={{ width: v + "%" }} />
            <span className="flex-1 rounded-full bg-amber-400" />
          </>
        )}
      </div>
      <div className="mt-3 flex justify-between text-xs text-zinc-500">
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-emerald-500" /> <Bi hi="चुकाया" en="Paid" inline /></span>
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-amber-400" /> <Bi hi="बाकी" en="Pending" inline /></span>
      </div>
    </div>
  );
}

function StatTile({ index, icon, dot, label, value, hint }) {
  return (
    <Tile index={index} className="flex min-w-0 flex-col justify-between gap-5 p-4 sm:p-6 md:col-span-3">
      <StatLabel icon={icon} dot={dot}>{label}</StatLabel>
      <div className="min-w-0">
        <CountUp value={value} className="block truncate text-xl font-semibold tracking-tight text-zinc-950 sm:text-[1.75rem] sm:leading-tight" />
        <p className="mt-1 text-xs text-zinc-500">{hint}</p>
      </div>
    </Tile>
  );
}

function PayNextTile({ index, payNext, onPick }) {
  if (!payNext) {
    return (
      <Tile index={index} className="flex min-w-0 flex-col justify-between gap-5 p-4 sm:p-6 md:col-span-3">
        <StatLabel icon="coins"><Bi en="Pay next" hi="अगला भुगतान" inline /></StatLabel>
        <div>
          <div className="flex items-center gap-1.5 text-lg font-semibold tracking-tight text-emerald-600"><Icon name="check" size={18} /> <Bi en="Nobody" hi="कोई नहीं" inline /></div>
          <p className="mt-1 text-xs text-zinc-500"><Bi hi="किसी का कुछ बाकी नहीं" en="Nothing owed" inline /></p>
        </div>
      </Tile>
    );
  }
  return (
    <Tile
      as="button"
      type="button"
      index={index}
      interactive
      onClick={() => onPick(payNext.name)}
      title="Show their entries"
      className="group flex min-w-0 flex-col justify-between gap-5 p-4 text-left sm:p-6 md:col-span-3"
    >
      <div className="flex w-full items-center justify-between gap-2">
        <StatLabel icon="coins" className="min-w-0"><Bi en="Pay next" hi="अगला भुगतान" inline className="truncate" /></StatLabel>
        <Icon name="arrow" size={16} className="text-zinc-300 transition-[color,transform] group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-indigo-600" />
      </div>
      <div className="w-full min-w-0">
        <div className="truncate text-lg font-semibold tracking-tight text-zinc-950">
          {payNext.name === "(no name)" ? <Bi en="No name" hi="बिना नाम" inline /> : payNext.name}
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          <span className="num font-semibold text-amber-700">{inr(payNext.amount)}</span> · <Bi hi={`${payNext.count} एंट्री`} en="pending" inline />
        </p>
      </div>
    </Tile>
  );
}

function CategoriesTile({ index, cats, total, onPick }) {
  const top = cats.length > 5 ? cats.slice(0, 4) : cats;
  const rest = cats.length > 5 ? cats.slice(4).reduce((s, [, a]) => s + a, 0) : 0;
  const pct = (a) => (total > 0 ? (a / total) * 100 : 0);
  return (
    <Tile index={index} className="col-span-2 p-5 sm:p-6 md:col-span-6 lg:col-span-12">
      <div className="flex items-center justify-between gap-3">
        <StatLabel icon="pie"><Bi en="Where the money went" hi="पैसा कहाँ गया" inline /></StatLabel>
        {cats.length > 0 && <span className="hidden text-xs text-zinc-400 sm:block"><Bi hi="छूकर फ़िल्टर करें" en="Tap to filter" inline /></span>}
      </div>

      {cats.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500"><Bi hi="अभी कोई खर्च नहीं" en="No expenses yet" inline /></p>
      ) : (
        <>
          <div className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-zinc-100">
            {cats.map(([id, a], i) => (
              <m.span
                key={id}
                className={cx("rounded-full", TONE[categoryTone(id)].dot)}
                initial={{ width: 0 }}
                animate={{ width: pct(a) + "%" }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.15 + i * 0.04 }}
              />
            ))}
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-1 min-[440px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {top.map(([id, a]) => (
              <li key={id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onPick(id)}
                  title="Show these entries"
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 pointer-coarse:py-2.5"
                >
                  <span className={cx("size-2 shrink-0 self-start rounded-full mt-1.5", TONE[categoryTone(id)].dot)} />
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span lang="hi" className="truncate font-medium text-zinc-800">{categoryHi(id)}</span>
                    <span className="truncate text-xs text-zinc-400">{categoryLabel(id)}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end leading-tight">
                    <span className="num font-semibold text-zinc-900">{inr(a)}</span>
                    <span className="num text-xs text-zinc-400">{Math.round(pct(a))}%</span>
                  </span>
                </button>
              </li>
            ))}
            {rest > 0 && (
              <li className="flex min-w-0 items-center gap-2.5 px-2.5 py-2 text-sm text-zinc-500">
                <span className="mt-1.5 size-2 shrink-0 self-start rounded-full bg-zinc-300" />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span lang="hi" className="truncate font-medium">+{cats.length - 4} और</span>
                  <span className="truncate text-xs text-zinc-400">more categories</span>
                </span>
                <span className="flex shrink-0 flex-col items-end leading-tight">
                  <span className="num font-semibold text-zinc-700">{inr(rest)}</span>
                  <span className="num text-xs text-zinc-400">{Math.round(pct(rest))}%</span>
                </span>
              </li>
            )}
          </ul>
        </>
      )}
    </Tile>
  );
}

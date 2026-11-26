import { useEffect, useMemo, useState } from "react";
import Bi from "./Bi";
import useCountUp from "./useCountUp";
import ExpenseForm from "./ExpenseForm";
import Timeline from "./Timeline";
import Parties from "./Parties";
import Icon from "./Icon";
import { onSnapshot, orderBy, query } from "firebase/firestore";
import { expensesCol } from "./firebase";
import { categoriesFor, categoryLabel, inr, isoDate, today } from "./utils";

export default function Expenses({ user, project, role }) {
  const canEdit = role === "owner" || role === "editor";
  const [list, setList] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // the entry being edited, or null
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // 'all' | 'paid' | 'pending'
  const [tab, setTab] = useState("timeline"); // 'timeline' | 'parties'
  const [sheetOpen, setSheetOpen] = useState(false); // mobile: add/edit form as bottom sheet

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

  // Esc closes the mobile sheet
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e) => e.key === "Escape" && closeSheet();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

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
          [
            x.desc,
            x.descHi,
            x.descEn,
            x.party,
            x.partyHi,
            x.phone,
            x.note,
            x.noteHi,
            categoryLabel(x.category),
          ]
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
    setSheetOpen(true);
    setTimeout(() => document.getElementById("expense-desc")?.focus({ preventScroll: true }), 320);
  }

  function closeSheet() {
    setSheetOpen(false);
    setEditing(null);
  }

  const filtered = search.trim() !== "" || filter !== "all";
  const pct = Math.round(paidPct);

  return (
    <>
      <div className="stats">
        <div className="card stat feature">
          <span className="stat-label"><Icon name="wallet" size={15} /> <Bi en="Total spent" hi="कुल खर्च" /></span>
          <CountUp className="stat-value" value={total} />
          <Progress pct={paidPct} />
          <span className="stat-hint"><Bi hi={`${list.length} एंट्री · ${pct}% चुकाया`} en={`${list.length} entries · ${pct}% paid`} inline /></span>
        </div>
        <div className="card stat paid">
          <span className="stat-label"><Icon name="check" size={15} /> <Bi en="Paid" hi="चुकाया" /></span>
          <CountUp className="stat-value" value={paid} />
          <span className="stat-hint"><Bi hi={`${list.length - pendingCount} एंट्री`} en="entries" inline /></span>
        </div>
        <div className="card stat pending">
          <span className="stat-label"><Icon name="clock" size={15} /> <Bi en="Pending" hi="बाकी" /></span>
          <CountUp className="stat-value" value={total - paid} />
          <span className="stat-hint">{pendingCount ? <Bi hi={`${pendingCount} चुकाना बाकी`} en="to settle" inline /> : <Bi hi="सब चुकता" en="All settled" inline />}</span>
        </div>
        <div className="card stat">
          <span className="stat-label"><Icon name="calendar" size={15} /> <Bi en="Today" hi="आज" /></span>
          <CountUp className="stat-value" value={todayTotal} />
          <span className="stat-hint"><Bi hi={`${todayList.length} एंट्री`} en={todayList.length === 1 ? "entry" : "entries"} inline /></span>
        </div>
      </div>

      {error && (
        <div className="alert error" role="alert">
          <Icon name="alert" size={16} />
          <div><b>{error.code}</b> {error.message}</div>
        </div>
      )}

      <div className={"layout" + (canEdit ? "" : " readonly")}>
        {canEdit && (
          <>
            <div className={"backdrop" + (sheetOpen ? " open" : "")} onClick={closeSheet} />
            <ExpenseForm
              user={user}
              projectId={project.id}
              categories={categoriesFor(project.type)}
              parties={parties}
              editing={editing}
              open={sheetOpen}
              onClose={closeSheet}
              onDone={() => { if (editing) setSheetOpen(false); setEditing(null); }}
            />
          </>
        )}

        <div>
          <div className="toolbar">
            <div className="segmented" role="tablist">
              <button
                role="tab"
                aria-selected={tab === "timeline"}
                className={tab === "timeline" ? "on" : ""}
                onClick={() => setTab("timeline")}
              >
                <Icon name="list" size={15} /> <Bi en="Timeline" hi="रोज़नामचा" /> <span className="count">{shown.length}</span>
              </button>
              <button
                role="tab"
                aria-selected={tab === "parties"}
                className={tab === "parties" ? "on" : ""}
                onClick={() => setTab("parties")}
              >
                <Icon name="users" size={15} /> <Bi en="Parties" hi="पार्टियाँ" /> <span className="count">{shown.length ? shownParties : 0}</span>
              </button>
            </div>
            <div className="search">
              <Icon name="search" size={16} className="icon-left" />
              <input
                className="input"
                type="search"
                placeholder="खोजें… / Search entries…"
                aria-label="Search entries"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button className="btn btn-ghost icon-btn clear" onClick={() => setSearch("")} aria-label="Clear search">
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
            <div className="segmented" aria-label="Filter by status">
              {["all", "pending", "paid"].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  className={filter === f ? "on" : ""}
                  onClick={() => setFilter(f)}
                >
                  <Bi en={f[0].toUpperCase() + f.slice(1)} hi={{ all: "सभी", pending: "बाकी", paid: "चुकाया" }[f]} />
                </button>
              ))}
            </div>
          </div>

          <div className="tab-panel" key={tab + filter}>
          {!loaded ? (
            <div className="stack">
              {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 88, animationDelay: i * 120 + "ms" }} />)}
              <p className="loading-text"><span className="spinner sm" /> <Bi hi="खर्च लोड हो रहे हैं…" en="Loading expenses" inline /></p>
            </div>
          ) : tab === "timeline" ? (
            <Timeline
              list={shown}
              projectId={project.id}
              canEdit={canEdit}
              onEdit={startEdit}
              filtered={list.length > 0}
              onAdd={canEdit ? openAdd : null}
            />
          ) : (
            <Parties list={shown} onPick={pickParty} />
          )}
          </div>

          {loaded && list.length > 0 && (
            <p className="muted small footnote">
              {filtered
                ? <Bi hi={`${list.length} में से ${shown.length} एंट्री`} en={`Showing ${shown.length} of ${list.length}`} inline />
                : <Bi hi={`${list.length} एंट्री`} en="entries" inline />}
              {filtered && (
                <> · <button className="party-name small" style={{ fontWeight: 600 }} onClick={() => { setSearch(""); setFilter("all"); }}><Bi en="Clear filters" hi="फ़िल्टर हटाएँ" inline /></button></>
              )}
            </p>
          )}
        </div>
      </div>

      {canEdit && !sheetOpen && (
        <button className="btn btn-primary fab" onClick={openAdd}>
          <Icon name="plus" size={20} /> <Bi en="Add expense" hi="खर्च जोड़ें" />
        </button>
      )}
    </>
  );
}

function CountUp({ value, className }) {
  const v = useCountUp(value);
  return <span className={className}>{inr(v)}</span>;
}

function Progress({ pct }) {
  const v = useCountUp(pct, 900);
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="चुकाया · paid">
      <span style={{ width: v + "%" }} />
    </div>
  );
}

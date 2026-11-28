import { initials, inr, shortDate } from "./utils";
import Bi, { BiText } from "./Bi";
import Icon from "./Icon";
import { Badge, Button, Dot, EmptyState, Tile } from "./ui";
import { cx } from "./tokens";

export default function Parties({ list, onPick }) {
  // add up every entry per party name (case doesn't matter: "Sharma" = "sharma")
  const map = {};
  for (const x of list) {
    const name = x.party?.trim() || "(no name)";
    const key = name.toLowerCase();
    const p = (map[key] ||= { name, phone: "", total: 0, pending: 0, count: 0, last: "" });
    p.total += x.amount;
    if (x.status === "pending") p.pending += x.amount;
    p.count += 1;
    if (x.phone) {
      p.phone = x.phone;
      if (x.partyHi) p.hi = x.partyHi;
    }
    if (x.date > p.last) p.last = x.date;
  }
  // people you still owe come first, biggest amount on top
  const parties = Object.values(map).sort((a, b) => b.pending - a.pending || b.total - a.total);

  if (!parties.length) {
    return (
      <EmptyState
        icon="users"
        title={<Bi en="No parties yet" hi="अभी कोई पार्टी नहीं" />}
        text={<BiText hi="खर्च में “किसको दिया” भरें, वह यहाँ दिखेगा" en="Add a “Paid to” name on an expense and it will show up here." />}
      />
    );
  }

  const avatarText = (p) => (p.name === "(no name)" ? "?" : initials(p.name));
  const status = (p) => p.pending
    ? <Badge tone="pending"><Dot className="bg-amber-500" /><span className="num">{inr(p.pending)}</span></Badge>
    : <Badge tone="paid"><Icon name="check" size={13} /> <Bi en="Settled" hi="चुकता" inline /></Badge>;
  const Name = ({ p, className }) => (
    <button type="button" className={cx("max-w-full truncate rounded text-left font-semibold text-zinc-950 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40", className)} onClick={() => onPick(p.name)} title="Show this party's entries">
      <span lang={p.hi ? "hi" : undefined}>{p.hi || p.name}</span>
    </button>
  );

  return (
    <>
      {/* tablets & desktop: table */}
      <Tile className="hidden overflow-hidden rounded-2xl md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-black/[0.06] bg-zinc-50/70 text-left text-xs font-medium text-zinc-500">
              <th className="px-5 py-3 font-medium"><Bi en="Party" hi="पार्टी" inline /></th>
              <th className="px-5 py-3 font-medium"><Bi en="Phone" hi="फ़ोन" inline /></th>
              <th className="px-5 py-3 text-right font-medium"><Bi en="Total" hi="कुल" inline /></th>
              <th className="px-5 py-3 text-right font-medium"><Bi en="Pending" hi="बाकी" inline /></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05]">
            {parties.map((p) => (
              <tr key={p.name} className="transition-colors hover:bg-zinc-50/70">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-600 ring-1 ring-black/5">{avatarText(p)}</span>
                    <div className="min-w-0">
                      <Name p={p} />
                      {p.hi && p.hi !== p.name && <div className="truncate text-xs text-zinc-500">{p.name}</div>}
                      <div className="text-xs text-zinc-400"><Bi hi={`${p.count} एंट्री`} en={`${p.count === 1 ? "entry" : "entries"} · last ${shortDate(p.last)}`} inline /></div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  {p.phone && <a className="num inline-flex items-center gap-1.5 whitespace-nowrap text-zinc-500 no-underline hover:text-indigo-600" href={"tel:" + p.phone}><Icon name="phone" size={14} /> {p.phone}</a>}
                </td>
                <td className="num whitespace-nowrap px-5 py-3.5 text-right font-semibold text-zinc-950">{inr(p.total)}</td>
                <td className="px-5 py-3.5 text-right">{status(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tile>

      {/* phones: one tile per party */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {parties.map((p, i) => {
          const paidPct = p.total > 0 ? ((p.total - p.pending) / p.total) * 100 : 100;
          return (
            <Tile key={p.name} as="article" index={i} className="flex min-w-0 flex-col gap-4 rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-600 ring-1 ring-black/5">{avatarText(p)}</span>
                <div className="min-w-0 flex-1">
                  <Name p={p} className="text-[0.9375rem]" />
                  {p.hi && p.hi !== p.name && <div className="truncate text-xs text-zinc-500">{p.name}</div>}
                  <div className="text-xs text-zinc-400"><Bi hi={`${p.count} एंट्री`} en={`last ${shortDate(p.last)}`} inline /></div>
                </div>
                {p.pending
                  ? <Badge tone="pending"><Dot className="bg-amber-500" /><Bi hi="बाकी" en="Pending" inline /></Badge>
                  : <Badge tone="paid"><Icon name="check" size={13} /> <Bi hi="चुकता" en="Settled" inline /></Badge>}
              </div>

              <div className="grid grid-cols-3 divide-x divide-black/[0.06] rounded-xl bg-zinc-50 py-2.5 ring-1 ring-inset ring-black/[0.04]">
                <Amount label={<Bi hi="कुल" en="Total" inline />} value={p.total} />
                <Amount label={<Bi hi="चुकाया" en="Paid" inline />} value={p.total - p.pending} className="text-emerald-700" />
                <Amount label={<Bi hi="बाकी" en="Pending" inline />} value={p.pending} className={p.pending ? "text-amber-700" : "text-zinc-400"} />
              </div>
              <div className="-mt-1 h-1 overflow-hidden rounded-full bg-amber-100" aria-hidden="true">
                <span className="block h-full rounded-full bg-emerald-500" style={{ width: paidPct + "%" }} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {p.phone ? (
                  <Button as="a" size="sm" href={"tel:" + p.phone} className="no-underline"><Icon name="phone" size={15} /> <span className="num">{p.phone}</span></Button>
                ) : <span />}
                <Button variant="ghost" size="sm" onClick={() => onPick(p.name)}>
                  <Bi hi="एंट्री देखें" en="View entries" inline /> <Icon name="chevron" size={15} />
                </Button>
              </div>
            </Tile>
          );
        })}
      </div>
    </>
  );
}

function Amount({ label, value, className = "text-zinc-950" }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5 px-1">
      <span className="text-[0.6875rem] text-zinc-500">{label}</span>
      <b className={cx("num text-sm font-semibold [overflow-wrap:anywhere]", className)}>{inr(value)}</b>
    </div>
  );
}

import { initials, inr, shortDate } from "./utils";
import Bi, { BiText } from "./Bi";
import Icon from "./Icon";

export default function Parties({ list, onPick }) {
  // add up every entry per party name (case doesn't matter: "Sharma" = "sharma")
  const map = {};
  for (const x of list) {
    const name = x.party?.trim() || "(no name)";
    const key = name.toLowerCase();
    const p = (map[key] ||= {
      name,
      phone: "",
      total: 0,
      pending: 0,
      count: 0,
      last: "",
    });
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
  const parties = Object.values(map).sort(
    (a, b) => b.pending - a.pending || b.total - a.total,
  );

  if (!parties.length) {
    return (
      <div className="card empty">
        <div className="empty-icon"><Icon name="users" size={26} /></div>
        <h3><Bi en="No parties yet" hi="अभी कोई पार्टी नहीं" /></h3>
        <BiText hi="खर्च में “किसको दिया” भरें, वह यहाँ दिखेगा" en="Add a “Paid to” name on an expense and it will show up here." />
      </div>
    );
  }

  const avatarText = (p) => (p.name === "(no name)" ? "?" : initials(p.name));
  const pendingBadge = (p) => p.pending
    ? <span className="badge pending">{inr(p.pending)}</span>
    : <span className="badge paid"><Icon name="check" size={13} /> <Bi en="Settled" hi="चुकता" inline /></span>;

  return (
    <>
      {/* desktop / tablet: table */}
      <div className="card table-wrap party-table">
        <table>
          <thead>
            <tr>
              <th><Bi en="Party" hi="पार्टी" /></th>
              <th><Bi en="Phone" hi="फ़ोन" /></th>
              <th className="num"><Bi en="Total" hi="कुल" /></th>
              <th className="num"><Bi en="Pending" hi="बाकी" /></th>
            </tr>
          </thead>
          <tbody>
            {parties.map((p, i) => (
              <tr key={p.name} style={{ "--j": Math.min(i, 10) }}>
                <td>
                  <div className="party-cell">
                    <span className="avatar">{avatarText(p)}</span>
                    <div>
                      <button className="party-name" onClick={() => onPick(p.name)} title="Show this party's entries">
                        <span lang={p.hi ? "hi" : undefined}>{p.hi || p.name}</span>
                      </button>
                      {p.hi && p.hi !== p.name && <div className="small muted">{p.name}</div>}
                      <div className="faint small">
                        <Bi hi={`${p.count} एंट्री`} en={`${p.count === 1 ? "entry" : "entries"} · last ${shortDate(p.last)}`} inline />
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  {p.phone && <a className="phone-link" href={"tel:" + p.phone}><Icon name="phone" size={14} /> {p.phone}</a>}
                </td>
                <td className="num"><b>{inr(p.total)}</b></td>
                <td className="num">{pendingBadge(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* mobile: one card per party */}
      <div className="party-cards">
        {parties.map((p, i) => {
          const paidPct = p.total > 0 ? ((p.total - p.pending) / p.total) * 100 : 100;
          return (
            <article key={p.name} className="card party-card" style={{ "--j": Math.min(i, 10) }}>
              <div className="party-card-top">
                <span className="avatar lg">{avatarText(p)}</span>
                <div className="party-card-name">
                  <button className="party-name" onClick={() => onPick(p.name)}>
                    <span lang={p.hi ? "hi" : undefined}>{p.hi || p.name}</span>
                  </button>
                  {p.hi && p.hi !== p.name && <div className="small muted">{p.name}</div>}
                  <div className="faint small">
                    <Bi hi={`${p.count} एंट्री`} en={`last ${shortDate(p.last)}`} inline />
                  </div>
                </div>
                {p.pending
                  ? <span className="badge pending"><span className="dot" /><Bi hi="बाकी" en="Pending" inline /></span>
                  : <span className="badge paid"><Icon name="check" size={13} /> <Bi hi="चुकता" en="Settled" inline /></span>}
              </div>

              <div className="party-card-amounts">
                <div>
                  <span className="mini-label"><Bi hi="कुल" en="Total" inline /></span>
                  <b className="amount">{inr(p.total)}</b>
                </div>
                <div>
                  <span className="mini-label"><Bi hi="चुकाया" en="Paid" inline /></span>
                  <b className="amount paid-text">{inr(p.total - p.pending)}</b>
                </div>
                <div>
                  <span className="mini-label"><Bi hi="बाकी" en="Pending" inline /></span>
                  <b className={"amount" + (p.pending ? " pending-text" : " faint")}>{inr(p.pending)}</b>
                </div>
              </div>
              <div className="party-progress" aria-hidden="true"><span style={{ width: paidPct + "%" }} /></div>

              <div className="party-card-actions">
                {p.phone && (
                  <a className="btn btn-sm" href={"tel:" + p.phone}>
                    <Icon name="phone" size={15} /> {p.phone}
                  </a>
                )}
                <button className="btn btn-sm btn-ghost" onClick={() => onPick(p.name)}>
                  <Bi hi="एंट्री देखें" en="View entries" inline /> <Icon name="chevron" size={15} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

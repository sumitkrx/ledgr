import { categoryHi, categoryLabel, dayTitle, inr, PROJECT_TYPES } from './utils';

/*
  Timeline → PDF. The report opens as a print-ready page and the browser's print dialog
  saves it as PDF ("Save as PDF" / "Microsoft Print to PDF" / Share → Print on phones).
  Going through the browser keeps Hindi (Devanagari) text shaped correctly, which
  JavaScript PDF libraries don't do.

  Call it straight from a click handler, otherwise the browser may block the new window.
*/
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// main text (Hindi if we have it) + the other version underneath when it's different
function both(hi, ...others) {
  const main = (hi || others.find(Boolean) || '').trim();
  const alt = others.map((t) => (t || '').trim()).find((t) => t && t !== main);
  return `<div class="main" ${hi ? 'lang="hi"' : ''}>${esc(main)}</div>${alt ? `<div class="alt">${esc(alt)}</div>` : ''}`;
}

export function printTimeline({ project, list, filterLabel, user }) {
  const win = window.open('', '_blank');
  if (!win) return false;

  const type = PROJECT_TYPES[project.type] || PROJECT_TYPES.other;
  const sum = (xs) => xs.reduce((s, x) => s + x.amount, 0);
  const total = sum(list);
  const paid = sum(list.filter((x) => x.status === 'paid'));
  const pending = total - paid;

  const byDay = {};
  for (const x of list) (byDay[x.date] ||= []).push(x);
  const days = Object.keys(byDay).sort(); // oldest first, like a ledger

  const cats = {};
  for (const x of list) cats[x.category || 'other'] = (cats[x.category || 'other'] || 0) + x.amount;
  const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]);

  const range = days.length ? `${dayTitle(days[0]).replace(/^(Today|Yesterday) · /, '')} – ${dayTitle(days.at(-1)).replace(/^(Today|Yesterday) · /, '')}` : '';
  const printed = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  const dayBlocks = days.map((day) => {
    const items = byDay[day].sort((a, b) => (a.created || 0) - (b.created || 0));
    const dayPending = sum(items.filter((x) => x.status === 'pending'));
    return `
      <tbody class="day">
        <tr class="day-head">
          <th colspan="4">${esc(dayTitle(day).replace(/^(Today|Yesterday) · /, ''))}</th>
          <th class="amt">${dayPending > 0 ? `<span class="due">${inr(dayPending)} बाकी</span> ` : ''}${inr(sum(items))}</th>
        </tr>
        ${items.map((x) => `
          <tr>
            <td>${both(x.descHi, x.desc, x.descEn)}${x.note ? `<div class="note">${esc(x.noteHi || x.note)}${x.noteHi && x.note !== x.noteHi ? ` · ${esc(x.note)}` : ''}</div>` : ''}</td>
            <td><div class="main" lang="hi">${esc(categoryHi(x.category))}</div><div class="alt">${esc(categoryLabel(x.category))}</div></td>
            <td>${x.party ? both(x.partyHi, x.party) : '<span class="alt">—</span>'}${x.phone ? `<div class="alt">${esc(x.phone)}</div>` : ''}</td>
            <td><span class="status ${x.status}">${x.status === 'pending' ? 'बाकी · Pending' : 'चुकाया · Paid'}</span></td>
            <td class="amt ${x.status === 'pending' ? 'due' : ''}">${inr(x.amount)}</td>
          </tr>`).join('')}
      </tbody>`;
  }).join('');

  win.document.write(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(project.name)} — Khata ${esc(new Date().toISOString().slice(0, 10))}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400..700&family=Mukta:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 14mm 12mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 10.5pt/1.4 Inter, Mukta, system-ui, sans-serif; color: #18181b; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  [lang="hi"] { font-family: Mukta, Inter, sans-serif; }
  .wrap { max-width: 186mm; margin: 0 auto; padding: 8mm 0; }
  @media print { .wrap { padding: 0; } .noprint { display: none !important; } }
  header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 1.5px solid #18181b; padding-bottom: 10px; }
  h1 { margin: 0; font-size: 20pt; letter-spacing: -0.02em; }
  .sub { color: #71717a; font-size: 9.5pt; margin-top: 2px; }
  .meta { text-align: right; color: #71717a; font-size: 9pt; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 14px 0; }
  .stat { border: 1px solid #e4e4e7; border-radius: 8px; padding: 8px 10px; }
  .stat b { display: block; font-size: 14pt; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
  .stat span { color: #71717a; font-size: 8.5pt; }
  h2 { font-size: 10pt; text-transform: uppercase; letter-spacing: 0.06em; color: #52525b; margin: 18px 0 6px; }
  table { width: 100%; border-collapse: collapse; }
  td, th { text-align: left; vertical-align: top; padding: 6px 6px; }
  .ledger td { border-bottom: 1px solid #f0f0f2; }
  .ledger thead th { font-size: 8.5pt; color: #71717a; font-weight: 600; border-bottom: 1px solid #d4d4d8; }
  .day { break-inside: auto; }
  .day-head th { background: #f4f4f5; font-size: 9.5pt; padding: 5px 6px; break-after: avoid; }
  tr { break-inside: avoid; }
  .amt { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: 600; }
  .due { color: #b45309; }
  .main { font-weight: 500; }
  .alt, .note { color: #71717a; font-size: 8.5pt; }
  .note { margin-top: 2px; font-style: italic; }
  .status { font-size: 8.5pt; white-space: nowrap; padding: 1px 6px; border-radius: 99px; }
  .status.paid { background: #ecfdf5; color: #047857; }
  .status.pending { background: #fffbeb; color: #b45309; }
  .cats td { border-bottom: 1px solid #f0f0f2; padding: 4px 6px; }
  tfoot td { border-top: 1.5px solid #18181b; font-weight: 700; font-size: 11pt; padding-top: 8px; }
  .empty { padding: 30px; text-align: center; color: #71717a; }
  footer { margin-top: 18px; color: #a1a1aa; font-size: 8pt; text-align: center; }
  .bar { position: sticky; top: 0; display: flex; justify-content: center; gap: 8px; padding: 10px; background: #fafafa; border-bottom: 1px solid #e4e4e7; }
  .bar button { font: 600 14px Inter, sans-serif; padding: 10px 18px; border-radius: 10px; border: 1px solid #d4d4d8; background: #fff; cursor: pointer; }
  .bar button.primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
</style></head>
<body>
<div class="bar noprint"><button class="primary" onclick="print()">PDF सहेजें · Save as PDF</button><button onclick="close()">बंद करें · Close</button></div>
<div class="wrap">
  <header>
    <div>
      <h1>${esc(project.name)}</h1>
      <div class="sub"><span lang="hi">${esc(type.hi)}</span> · ${esc(type.label)}${range ? ` · ${esc(range)}` : ''}</div>
    </div>
    <div class="meta">रोज़नामचा · Timeline<br>${esc(filterLabel || 'All entries')}<br>${esc(printed)}</div>
  </header>

  <div class="stats">
    <div class="stat"><span>कुल · Total</span><b>${inr(total)}</b></div>
    <div class="stat"><span>चुकाया · Paid</span><b style="color:#047857">${inr(paid)}</b></div>
    <div class="stat"><span>बाकी · Pending</span><b style="color:#b45309">${inr(pending)}</b></div>
    <div class="stat"><span>एंट्री · Entries</span><b>${list.length}</b></div>
  </div>

  ${catRows.length ? `
  <h2>पैसा कहाँ गया · Where the money went</h2>
  <table class="cats"><tbody>
    ${catRows.map(([id, a]) => `<tr><td><span lang="hi">${esc(categoryHi(id))}</span> <span class="alt">· ${esc(categoryLabel(id))}</span></td><td class="amt" style="width:20%;font-weight:400;color:#71717a">${total ? Math.round((a / total) * 100) : 0}%</td><td class="amt" style="width:22%">${inr(a)}</td></tr>`).join('')}
  </tbody></table>` : ''}

  <h2>एंट्री · Entries</h2>
  ${list.length ? `
  <table class="ledger">
    <colgroup><col style="width:38%"><col style="width:15%"><col style="width:20%"><col style="width:13%"><col style="width:14%"></colgroup>
    <thead><tr><th>विवरण · Description</th><th>श्रेणी · Category</th><th>पार्टी · Party</th><th>स्थिति · Status</th><th class="amt">राशि · Amount</th></tr></thead>
    ${dayBlocks}
    <tfoot><tr><td colspan="4">कुल · Total</td><td class="amt">${inr(total)}</td></tr></tfoot>
  </table>` : '<div class="empty">कोई एंट्री नहीं · No entries</div>'}

  <footer>${user?.displayName ? `${esc(user.displayName)} · ` : ''}Ledgr</footer>
</div>
<script>
  // print once the Hindi font has loaded, otherwise the PDF can come out in a fallback font
  addEventListener('load', () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => print(), 250)));
</script>
</body></html>`);
  win.document.close();
  return true;
}

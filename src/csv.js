import { addDoc, collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import { db, expensesCol } from './firebase';
import { categoriesFor, isoDate, PROJECT_TYPES } from './utils';
import { normEmail } from './invites';

/*
  One CSV row = one expense. Every row also carries its project's name and type, so the
  same file format works for one project or for all of them, and can be uploaded again.

  project, project_type, date, description, amount, category, status, party, phone, note,
  description_hi, description_en, party_hi, note_hi, added_by
*/
export const COLUMNS = [
  'project', 'project_type', 'date', 'description', 'amount', 'category', 'status', 'party', 'phone', 'note',
  'description_hi', 'description_en', 'party_hi', 'note_hi', 'added_by',
];

// header names people might type instead of ours (lowercase, spaces → _)
const ALIASES = {
  project_name: 'project', type: 'project_type', desc: 'description', item: 'description', details: 'description',
  rupees: 'amount', rs: 'amount', 'amount_(₹)': 'amount', paid_to: 'party', name: 'party', mobile: 'phone',
  notes: 'note', remarks: 'note', by: 'added_by',
};

/* ---------- writing ---------- */

// Spreadsheet apps run cells starting with = + - @ as formulas; a leading ' stops that.
const guard = (s) => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);

function cell(v) {
  const s = guard(v == null ? '' : String(v));
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function expenseRow(project, x) {
  return {
    project: project.name,
    project_type: project.type || 'other',
    date: x.date,
    description: x.desc,
    amount: x.amount,
    category: x.category || 'other',
    status: x.status || 'paid',
    party: x.party,
    phone: x.phone,
    note: x.note,
    description_hi: x.descHi,
    description_en: x.descEn,
    party_hi: x.partyHi,
    note_hi: x.noteHi,
    added_by: x.byName,
  };
}

// projects: [{ project, expenses }] → CSV text
export function toCSV(groups) {
  const lines = [COLUMNS.join(',')];
  for (const { project, expenses } of groups) {
    const sorted = [...expenses].sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.created || 0) - (b.created || 0));
    for (const x of sorted) {
      const r = expenseRow(project, x);
      lines.push(COLUMNS.map((c) => cell(r[c])).join(','));
    }
  }
  return lines.join('\r\n') + '\r\n';
}

// BOM first so Excel reads the file as UTF-8 and Hindi shows correctly
export function downloadFile(name, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fileName = (name, ext) =>
  `${(name || 'khata').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '-') || 'khata'}-${isoDate()}.${ext}`;

// every expense of every given project, read once (not live)
export async function loadExpenses(projects) {
  return Promise.all(projects.map(async (project) => {
    const snap = await getDocs(expensesCol(project.id));
    const expenses = snap.docs.map((d) => {
      const x = d.data();
      return { ...x, id: d.id, date: x.date || isoDate(new Date(x.created)), status: x.status || 'paid' };
    });
    return { project, expenses };
  }));
}

export function downloadTemplate() {
  const sample = [
    COLUMNS.join(','),
    'Ghar,construction,2026-01-15,Cement 50 bags,18500,material,paid,Sharma Traders,9876543210,OPC 53 grade,,,,,',
    'Ghar,construction,16/01/2026,Mason wages,4200,labour,pending,Ramesh,,2 days,,,,,',
  ].join('\r\n') + '\r\n';
  downloadFile('khata-sample.csv', sample);
}

/* ---------- reading ---------- */

// RFC 4180: quoted fields, "" inside quotes, commas/newlines inside quotes
export function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const unguard = (s) => (/^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s);

// "2026-03-04", "04/03/2026", "4-3-2026", "04.03.26" (day first, as in India) → "2026-03-04"
function parseDate(s) {
  s = s.trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) return valid(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  return null;
}
function valid(y, mo, d) {
  const t = new Date(y, mo - 1, d);
  if (t.getFullYear() !== y || t.getMonth() !== mo - 1 || t.getDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseAmount(s) {
  const n = Number(s.replace(/[₹,\s]|rs\.?|inr/gi, ''));
  return Number.isFinite(n) && n >= 0 && s.trim() !== '' ? n : null;
}

const STATUS = { paid: 'paid', चुकाया: 'paid', done: 'paid', yes: 'paid', pending: 'pending', बाकी: 'pending', due: 'pending', unpaid: 'pending', no: 'pending' };

function typeId(s) {
  const k = s.trim().toLowerCase();
  if (!k) return 'other';
  if (PROJECT_TYPES[k]) return k;
  const hit = Object.entries(PROJECT_TYPES).find(([, t]) => t.label.toLowerCase() === k || t.hi === s.trim());
  return hit ? hit[0] : 'other';
}

// category id, English label or Hindi label → an id that exists for this project type
function categoryId(s, type) {
  const cats = categoriesFor(type);
  const k = s.trim().toLowerCase();
  const hit = cats.find((c) => c.id === k || c.label.toLowerCase() === k || c.hi === s.trim());
  return hit ? hit.id : cats.find((c) => c.id === 'other')?.id || cats[0].id;
}

/*
  CSV text → { entries, errors }
  entries: [{ project, projectType, data }] where data is ready to save as an expense
  errors:  [{ line, message }] for rows that were skipped
*/
export function readExpenses(text, { defaultProject = '', defaultType = 'other' } = {}) {
  const rows = parseCSV(text);
  if (!rows.length) return { entries: [], errors: [{ line: 1, message: 'The file is empty' }] };

  const head = rows[0].map((h) => {
    const k = h.trim().toLowerCase().replace(/\s+/g, '_');
    return ALIASES[k] || k;
  });
  if (!head.includes('description') || !head.includes('amount')) {
    return { entries: [], errors: [{ line: 1, message: 'Needs at least the columns "description" and "amount"' }] };
  }

  const entries = [];
  const errors = [];
  rows.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const r = {};
    head.forEach((h, j) => { r[h] = unguard((cells[j] ?? '').trim()); });

    const desc = r.description;
    const amount = parseAmount(r.amount || '');
    const date = r.date ? parseDate(r.date) : isoDate();
    if (!desc) return errors.push({ line, message: 'No description' });
    if (amount === null) return errors.push({ line, message: `Amount "${r.amount}" is not a number` });
    if (!date) return errors.push({ line, message: `Date "${r.date}" not understood (use YYYY-MM-DD or DD/MM/YYYY)` });

    const project = r.project || defaultProject;
    const projectType = r.project_type ? typeId(r.project_type) : defaultType;
    const status = STATUS[(r.status || '').toLowerCase()] || STATUS[r.status] || 'paid';
    const translated = Boolean(r.description_hi && r.description_en);

    entries.push({
      project,
      projectType,
      data: {
        date,
        desc: desc.slice(0, 200),
        amount,
        category: categoryId(r.category || '', projectType),
        status,
        party: (r.party || '').slice(0, 100),
        phone: (r.phone || '').slice(0, 30),
        note: (r.note || '').slice(0, 500),
        descHi: r.description_hi || '',
        descEn: r.description_en || '',
        partyHi: r.party_hi || '',
        noteHi: r.note_hi || '',
        translated,
        ...(r.added_by ? { byName: r.added_by } : {}),
      },
    });
  });
  return { entries, errors };
}

// the same expense already in the project? (so uploading a file twice doesn't double it)
export const sameKey = (x) =>
  [x.date, (x.desc || '').trim().toLowerCase(), Number(x.amount), (x.party || '').trim().toLowerCase()].join('|');

/* ---------- saving ---------- */

// write expenses into a project in batches (Firestore allows 500 writes per batch)
export async function saveExpenses(projectId, list, user) {
  const now = Date.now();
  for (let i = 0; i < list.length; i += 450) {
    const batch = writeBatch(db);
    list.slice(i, i + 450).forEach((data, j) => {
      batch.set(doc(expensesCol(projectId)), {
        byName: user.displayName,
        ...data,
        by: user.uid,
        created: now + i + j, // keeps the file's order for entries on the same day
      });
    });
    await batch.commit();
  }
}

// one new project per distinct project name in the file
export async function importAsNewProjects(entries, user) {
  const groups = new Map();
  for (const e of entries) {
    const key = e.project.trim() || 'Imported';
    if (!groups.has(key)) groups.set(key, { name: key, type: e.projectType, list: [] });
    groups.get(key).list.push(e.data);
  }
  const created = [];
  for (const g of groups.values()) {
    const ref = await addDoc(collection(db, 'projects'), {
      name: g.name.slice(0, 80),
      type: g.type,
      ownerId: user.uid,
      created: Date.now(),
      members: [user.uid],
      roles: {},
      invites: {},
      invitedEmails: [],
      people: { [user.uid]: { name: user.displayName, email: normEmail(user.email || '') } },
    });
    await saveExpenses(ref.id, g.list, user);
    created.push({ id: ref.id, name: g.name, count: g.list.length });
  }
  return created;
}

// small summary of what's about to be imported, for the confirm dialog
export function summarize(entries) {
  const projects = new Map();
  for (const e of entries) {
    const k = e.project.trim() || 'Imported';
    const p = projects.get(k) || { name: k, type: e.projectType, count: 0, total: 0 };
    p.count += 1;
    p.total += e.data.amount;
    projects.set(k, p);
  }
  return [...projects.values()];
}

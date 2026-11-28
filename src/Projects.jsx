import { useEffect, useState } from 'react';
import Bi, { BiText } from './Bi';
import { addDoc, collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { PROJECT_TYPES, TYPE_ICON } from './utils';
import Icon from './Icon';
import { toast } from './notify';
import { acceptInvite, declineInvite, normEmail, ROLE_LABEL, ROLE_HI } from './invites';
import { Badge, Button, Dialog, EmptyState, Field, Skeleton, Spinner, StatLabel, Tile } from './ui';
import { cx, inputClass } from './tokens';
import CsvImport from './CsvImport';
import { downloadFile, downloadTemplate, fileName, loadExpenses, toCSV } from './csv';

const ROLE_TEXT = {
  Owner: { hi: 'मालिक', tone: 'neutral' },
  'Can edit': { hi: 'बदल सकते हैं', tone: 'neutral' },
  'View only': { hi: 'सिर्फ़ देखें', tone: 'neutral' },
};

/*
  Home bento (12 cols on desktop, 6 on tablets, 1 on phones):
  ┌──────────── hello + New project (8) ───────────┐┌── count (4) ──┐
  ├──────────────── invites (12, if any) ──────────────────────────┤
  ├──────────── latest project (8) ────────────────┐┌─ project (4) ─┤
  ├─ project (4) ─┐┌─ project (4) ─┐┌─ + new (4) ───────────────────┤
*/
export default function Projects({ user }) {
  const [projects, setProjects] = useState(null); // null = loading
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);

  // only projects where I'm in "members" (the rules refuse anything else)
  useEffect(() => {
    const q = query(collection(db, 'projects'), where('members', 'array-contains', user.uid));
    return onSnapshot(
      q,
      (snap) => setProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.created - a.created)),
      setError,
    );
  }, [user.uid]);

  // projects someone invited my email address to
  const [invites, setInvites] = useState([]);
  const [inviteBusy, setInviteBusy] = useState(null);
  const myEmail = normEmail(user.email || '');
  useEffect(() => {
    if (!myEmail) return;
    const q = query(collection(db, 'projects'), where('invitedEmails', 'array-contains', myEmail));
    return onSnapshot(q, (snap) => setInvites(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), setError);
  }, [myEmail]);

  async function answer(p, accept) {
    setInviteBusy(p.id);
    try {
      if (accept) {
        await acceptInvite(p, user);
        toast.success(`“${p.name}” से जुड़ गए`, `Joined “${p.name}”`);
        location.hash = '#/p/' + p.id;
      } else {
        await declineInvite(p, user);
        toast.info('आमंत्रण मना किया', `Declined “${p.name}”`);
      }
    } catch (err) { toast.fail('जवाब नहीं भेजा जा सका', err); }
    finally { setInviteBusy(null); }
  }

  const [exporting, setExporting] = useState(false);
  async function exportAll() {
    setExporting(true);
    try {
      const groups = await loadExpenses(projects);
      downloadFile(fileName('all-projects', 'csv'), toCSV(groups));
      const n = groups.reduce((s, g) => s + g.expenses.length, 0);
      toast.success('CSV डाउनलोड हुई', `${projects.length} projects · ${n} entries`);
    } catch (err) { toast.fail('CSV नहीं बन सकी', err); }
    finally { setExporting(false); }
  }

  const firstName = user.displayName?.split(' ')[0];
  const owned = projects?.filter((p) => p.ownerId === user.uid).length || 0;
  const shared = (projects?.length || 0) - owned;

  return (
    <>
      <div className="grid grid-flow-dense grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5">
        {/* hello: the primary action lives here */}
        <Tile className="flex flex-col justify-between gap-8 p-6 sm:p-8 md:col-span-6 lg:col-span-8">
          <div>
            <p className="text-sm font-medium text-zinc-500">
              <span lang="hi">नमस्ते{firstName ? `, ${firstName}` : ''}</span>
              <span className="ml-1.5 opacity-60">· Welcome back</span>
            </p>
            <h1 lang="hi" className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">आपके प्रोजेक्ट</h1>
            <p className="mt-1 font-medium tracking-tight text-zinc-400">Your projects</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="lg" onClick={() => setCreating(true)}>
              <Icon name="plus" size={18} /> <Bi en="New project" hi="नया प्रोजेक्ट" inline />
            </Button>
            <CsvImport user={user} size="lg" />
            {projects?.length > 0 && (
              <Button variant="ghost" size="lg" onClick={exportAll} disabled={exporting} title="सभी प्रोजेक्ट CSV में · All projects as one CSV">
                {exporting ? <Spinner /> : <Icon name="download" size={18} />} <Bi en="Export all" hi="सब डाउनलोड" inline />
              </Button>
            )}
          </div>
          <p className="-mt-4 text-sm text-zinc-500">
            <Bi hi="घर, शादी, दुकान या यात्रा" en="house, wedding, shop or trip" inline />
            <span className="mx-1.5 text-zinc-300">·</span>
            <button type="button" className="font-medium text-indigo-600 hover:underline" onClick={downloadTemplate}>
              <Bi en="Sample CSV" hi="नमूना CSV" inline />
            </button>
          </p>
        </Tile>

        {/* count */}
        <Tile index={1} className="flex flex-col justify-between gap-6 p-6 sm:p-8 md:col-span-6 lg:col-span-4">
          <StatLabel icon="folder"><Bi hi="प्रोजेक्ट" en="Projects" inline /></StatLabel>
          <div className="num text-6xl font-semibold leading-none tracking-tight text-zinc-950">{projects ? projects.length : '–'}</div>
          <div className="grid grid-cols-2 divide-x divide-black/[0.06] rounded-2xl bg-zinc-50 py-3 ring-1 ring-inset ring-black/[0.04]">
            <MiniStat value={owned} hi="मेरे" en="Owned" />
            <MiniStat value={shared} hi="साझा" en="Shared" />
          </div>
        </Tile>

        {error && (
          <div role="alert" className="col-span-full flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-600/15">
            <Icon name="error" size={16} className="mt-0.5" /><div><b>{error.code}</b> {error.message}</div>
          </div>
        )}

        {invites.map((p, i) => {
          const r = p.invites?.[myEmail] === 'viewer' ? 'viewer' : 'editor';
          const from = p.people?.[p.ownerId]?.name || 'Someone';
          return (
            <Tile key={p.id} index={2 + i} className="col-span-full flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon name="mail" size={18} /></span>
              <div className="min-w-0 flex-1 basis-48">
                <div className="truncate font-semibold tracking-tight text-zinc-900">{p.name}</div>
                <div className="text-sm text-zinc-500"><Bi en={`${from} invited you · ${ROLE_LABEL[r]}`} hi={`${from} ने आपको जोड़ा · ${ROLE_HI[r]}`} inline /></div>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <Button variant="ghost" size="sm" className="flex-1 sm:flex-none" disabled={inviteBusy === p.id} onClick={() => answer(p, false)}>
                  <Bi en="Decline" hi="मना करें" inline />
                </Button>
                <Button variant="primary" size="sm" className="flex-1 sm:flex-none" disabled={inviteBusy === p.id} onClick={() => answer(p, true)}>
                  {inviteBusy === p.id ? <Spinner /> : <Icon name="check" size={15} />} <Bi en="Join" hi="जुड़ें" inline />
                </Button>
              </div>
            </Tile>
          );
        })}

        {projects === null && (
          <>
            <Skeleton className="h-52 md:col-span-6 lg:col-span-8" />
            <Skeleton className="h-52 md:col-span-3 lg:col-span-4" />
            <Skeleton className="h-52 md:col-span-3 lg:col-span-4" />
          </>
        )}

        {projects?.length === 0 && (
          <EmptyState
            className="col-span-full"
            icon="folder"
            title={<Bi en="No projects yet" hi="अभी कोई प्रोजेक्ट नहीं" />}
            text={<BiText hi="खर्च लिखना शुरू करने के लिए पहला प्रोजेक्ट बनाएँ" en="Create your first project to start tracking expenses." />}
            action={<Button variant="primary" onClick={() => setCreating(true)}><Icon name="plus" size={16} /> <Bi en="New project" hi="नया प्रोजेक्ट" inline /></Button>}
          />
        )}

        {projects?.map((p, i) => <ProjectTile key={p.id} p={p} user={user} featured={i === 0} index={i + 2} />)}

        {projects?.length > 0 && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="group flex min-h-40 flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-black/[0.14] p-6 text-zinc-500 transition-colors hover:border-indigo-400 hover:bg-white/60 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20 md:col-span-3 lg:col-span-4"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-white ring-1 ring-black/[0.06] transition-transform group-hover:scale-105">
              <Icon name="folderPlus" size={18} />
            </span>
            <Bi en="New project" hi="नया प्रोजेक्ट" className="items-center text-sm font-medium" />
          </button>
        )}
      </div>

      <NewProjectDialog user={user} open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function MiniStat({ value, hi, en }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="num text-xl font-semibold tracking-tight text-zinc-900">{value}</span>
      <span className="text-xs text-zinc-500"><Bi hi={hi} en={en} inline /></span>
    </div>
  );
}

function ProjectTile({ p, user, featured, index }) {
  const role = p.ownerId === user.uid ? 'Owner' : p.roles?.[user.uid] === 'viewer' ? 'View only' : 'Can edit';
  const people = p.members.length;
  const type = PROJECT_TYPES[p.type] || PROJECT_TYPES.other;
  return (
    <Tile
      as="a"
      href={'#/p/' + p.id}
      interactive
      index={index}
      className={cx(
        'group flex flex-col gap-6 text-inherit no-underline',
        featured ? 'p-6 sm:p-7 md:col-span-6 lg:col-span-8' : 'p-5 sm:p-6 md:col-span-3 lg:col-span-4',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cx('flex items-center justify-center rounded-xl', featured ? 'size-11 bg-indigo-50 text-indigo-600' : 'size-10 bg-zinc-100 text-zinc-600')}>
          <Icon name={TYPE_ICON[p.type] || 'folder'} size={featured ? 21 : 19} />
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          {featured && <Badge tone="indigo"><Bi en="Latest" hi="सबसे नया" inline /></Badge>}
          <Badge tone={ROLE_TEXT[role].tone}><Bi en={role} hi={ROLE_TEXT[role].hi} inline /></Badge>
        </div>
      </div>

      <div className="mt-auto min-w-0">
        <div className={cx('font-semibold tracking-tight text-zinc-950 [overflow-wrap:anywhere]', featured ? 'text-2xl sm:text-[1.75rem]' : 'text-lg')}>{p.name}</div>
        <div className="mt-1 text-sm text-zinc-500"><Bi en={type.label} hi={type.hi} inline /></div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-4 text-sm text-zinc-500">
        <span className="flex min-w-0 items-center gap-4">
          <span className="flex items-center gap-1.5"><Icon name="users" size={15} /> <Bi en={`${people} ${people === 1 ? 'person' : 'people'}`} hi={`${people} लोग`} inline /></span>
          {featured && p.created > 1e12 && (
            <span className="hidden items-center gap-1.5 sm:flex">
              <Icon name="calendar" size={15} />
              <span className="num">{new Date(p.created).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </span>
          )}
        </span>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 transition-colors duration-200 group-hover:bg-indigo-600 group-hover:text-white">
          <Icon name="arrow" size={16} className="transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px" />
        </span>
      </div>
    </Tile>
  );
}

function NewProjectDialog({ user, open, onClose }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('construction');
  const [saving, setSaving] = useState(false);

  async function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const ref = await addDoc(collection(db, 'projects'), {
        name: name.trim(),
        type,
        ownerId: user.uid,
        created: Date.now(),
        members: [user.uid],
        roles: {},                                   // other people's roles: uid -> 'editor' | 'viewer'
        invites: {},                                 // pending invites: email -> 'editor' | 'viewer'
        invitedEmails: [],                           // same emails as a list, so invitees can query for them
        people: { [user.uid]: { name: user.displayName, email: normEmail(user.email || '') } },
      });
      toast.success(`“${name.trim()}” बन गया`, 'Project created');
      setName('');
      onClose();
      location.hash = '#/p/' + ref.id;               // open the new project
    } catch (err) {
      toast.fail('प्रोजेक्ट नहीं बन सका', err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={<Bi en="New project" hi="नया प्रोजेक्ट" />}>
      <form onSubmit={create} className="flex flex-col gap-5 px-5 pt-5 sm:px-6">
        <Field label={<Bi en="Project name" hi="प्रोजेक्ट का नाम" inline />}>
          <input
            autoFocus
            className={cx(inputClass, 'h-12')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="जैसे घर, प्लॉट 42 · e.g. Ghar, Plot 42"
            maxLength={80}
            required
          />
        </Field>

        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Project type">
          <span className="text-[0.8125rem] font-medium text-zinc-700"><Bi en="Type · sets the expense categories" hi="प्रकार" inline /></span>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(PROJECT_TYPES).map(([id, t]) => {
              const on = type === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setType(id)}
                  className={cx(
                    'flex min-h-14 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm font-medium transition-[background-color,border-color,color,transform] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20',
                    on ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-[inset_0_0_0_1px_var(--color-indigo-500)]' : 'border-black/[0.08] text-zinc-600 hover:border-black/20 hover:text-zinc-900',
                  )}
                >
                  <Icon name={TYPE_ICON[id]} size={17} className={on ? 'text-indigo-600' : 'text-zinc-400'} />
                  <Bi en={t.label} hi={t.hi} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="sticky bottom-0 -mx-5 border-t border-black/[0.06] bg-white/90 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 backdrop-blur sm:-mx-6 sm:px-6 sm:pb-6">
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={saving}>
            {saving ? <Spinner /> : <Icon name="plus" size={18} />}
            {saving ? <Bi en="Creating…" hi="बन रहा है…" inline /> : <Bi en="Create project" hi="प्रोजेक्ट बनाएँ" inline />}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

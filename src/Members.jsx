import { useState } from 'react';
import Bi, { BiText } from './Bi';
import { arrayRemove, arrayUnion, deleteField, doc, FieldPath, updateDoc } from 'firebase/firestore';
import { EMAIL_RE, inviteKey, normEmail, ROLE_HI, ROLE_LABEL } from './invites';
import { db } from './firebase';
import Icon from './Icon';
import { toast } from './notify';
import { Avatar, Badge, Button, IconButton, Spinner } from './ui';
import { cx, inputClass, selectClass } from './tokens';

// "People" dialog on a project: everyone sees who's in; the owner can invite, change roles and remove.
export default function Members({ user, project, role }) {
  const isOwner = role === 'owner';
  const [email, setEmail] = useState('');
  const [newRole, setNewRole] = useState('editor');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // inline form problems only: { text }
  const ref = doc(db, 'projects', project.id);

  const people = project.people || {};
  const members = (project.members || []).map((uid) => ({
    uid,
    name: people[uid]?.name || 'Unknown',
    email: people[uid]?.email || '',
    role: uid === project.ownerId ? 'owner' : project.roles?.[uid] === 'viewer' ? 'viewer' : 'editor',
  })).sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : a.name.localeCompare(b.name)));
  const invites = Object.entries(project.invites || {});

  // ok = [hindi, english] for the success toast
  async function run(fn, ok) {
    setBusy(true);
    setStatus(null);
    try { await fn(); if (ok) toast.success(...ok); }
    catch (e) { toast.fail('बदलाव नहीं हो सका', e); }
    finally { setBusy(false); }
  }

  function invite(e) {
    e.preventDefault();
    const addr = normEmail(email);
    if (!EMAIL_RE.test(addr)) return setStatus({ text: 'Enter a valid email address · सही ईमेल लिखें' });
    if (members.some((m) => normEmail(m.email) === addr)) return setStatus({ text: 'Already in this project · पहले से जुड़े हैं' });
    run(async () => {
      await updateDoc(ref, inviteKey(addr), newRole, 'invitedEmails', arrayUnion(addr));
      setEmail('');
    }, [`${addr} को आमंत्रण भेजा`, "They'll see it when they sign in with this email"]);
  }

  const cancelInvite = (addr) => run(() => updateDoc(ref, inviteKey(addr), deleteField(), 'invitedEmails', arrayRemove(addr)), ['आमंत्रण रद्द किया', `Invite to ${addr} cancelled`]);
  const changeRole = (uid, r) => run(() => updateDoc(ref, new FieldPath('roles', uid), r), [`अब: ${ROLE_HI[r]}`, `Role changed to ${ROLE_LABEL[r]}`]);
  const remove = (m) => {
    if (!confirm(`Remove ${m.name} from this project?`)) return;
    run(() => updateDoc(ref, 'members', arrayRemove(m.uid), new FieldPath('roles', m.uid), deleteField(), new FieldPath('people', m.uid), deleteField()), [`${m.name} को हटाया`, 'Removed from this project']);
  };
  const leave = () => {
    if (!confirm('Leave this project? You will lose access until someone invites you again.')) return;
    run(async () => {
      await updateDoc(ref, 'members', arrayRemove(user.uid), new FieldPath('roles', user.uid), deleteField(), new FieldPath('people', user.uid), deleteField());
      location.hash = '';
    }, ['प्रोजेक्ट छोड़ दिया', `You left “${project.name}”`]);
  };

  function copyLink() {
    const link = location.origin + location.pathname + '#/p/' + project.id;
    navigator.clipboard?.writeText(link).then(
      () => toast.success('लिंक कॉपी हुआ', 'Link copied'),
      () => setStatus({ text: link }),
    );
  }

  return (
    <div className="flex flex-col gap-6 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pb-6">
      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-[0.8125rem] font-medium text-zinc-500"><Bi en={`${members.length} in this project`} hi="सदस्य" inline /></h3>
          {isOwner && invites.length > 0 && <Badge tone="pending"><Bi en={`${invites.length} invited`} hi={`${invites.length} आमंत्रित`} inline /></Badge>}
        </div>
        <ul className="divide-y divide-black/[0.06] rounded-2xl ring-1 ring-inset ring-black/[0.06]">
          {members.map((m) => (
            <li key={m.uid} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <Avatar name={m.name} />
              <div className="flex min-w-0 flex-1 basis-40 flex-col">
                <b className="truncate text-sm font-semibold text-zinc-900">{m.name}{m.uid === user.uid && <span className="font-normal text-zinc-400"> (you)</span>}</b>
                {m.email && <span className="truncate text-xs text-zinc-500">{m.email}</span>}
              </div>
              {isOwner && m.role !== 'owner' ? (
                <div className="ml-11 flex flex-1 items-center gap-1 sm:ml-0 sm:flex-none">
                  <select className={cx(selectClass, 'h-9 flex-1 text-sm sm:w-auto sm:flex-none')} value={m.role} disabled={busy} onChange={(e) => changeRole(m.uid, e.target.value)} aria-label={`Role for ${m.name}`}>
                    <option value="editor">Can edit · बदल सकते हैं</option>
                    <option value="viewer">View only · सिर्फ़ देखें</option>
                  </select>
                  <IconButton icon="x" label={`Remove ${m.name}`} variant="danger" disabled={busy} onClick={() => remove(m)} />
                </div>
              ) : (
                <Badge tone={m.role === 'owner' ? 'indigo' : 'neutral'}><Bi en={ROLE_LABEL[m.role]} hi={ROLE_HI[m.role]} inline /></Badge>
              )}
            </li>
          ))}
          {isOwner && invites.map(([addr, r]) => (
            <li key={addr} className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-600/15"><Icon name="mail" size={15} /></span>
              <div className="flex min-w-0 flex-1 flex-col">
                <b className="truncate text-sm font-semibold text-zinc-900">{addr}</b>
                <span className="text-xs text-zinc-500"><Bi en={`Invited · ${ROLE_LABEL[r] || ROLE_LABEL.editor}`} hi="आमंत्रण भेजा" inline /></span>
              </div>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => cancelInvite(addr)}><Bi en="Cancel" hi="रद्द करें" inline /></Button>
            </li>
          ))}
        </ul>
      </section>

      {isOwner && (
        <form className="flex flex-col gap-3" onSubmit={invite}>
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.8125rem] font-medium text-zinc-700"><Bi en="Invite by email" hi="ईमेल से जोड़ें" inline /></span>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input className={cx(inputClass, 'h-11 sm:flex-1')} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setStatus(null); }} placeholder="name@gmail.com" autoComplete="off" required />
              <select className={cx(selectClass, 'h-11 sm:w-auto')} value={newRole} onChange={(e) => setNewRole(e.target.value)} aria-label="Role">
                <option value="editor">Can edit · बदल सकते हैं</option>
                <option value="viewer">View only · सिर्फ़ देखें</option>
              </select>
            </div>
          </label>
          {status && <p className="m-0 flex items-start gap-1.5 text-sm text-rose-600 [overflow-wrap:anywhere]" role="alert"><Icon name="error" size={15} className="mt-0.5" />{status.text}</p>}
          <BiText
            className="text-xs text-zinc-500"
            hi="वे इसी ईमेल के Google खाते से लॉग इन करके आमंत्रण स्वीकार करेंगे"
            en="They accept it by signing in with the Google account for this email. Share the app link with them."
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="ghost" size="sm" onClick={copyLink}><Icon name="link" size={15} /> <Bi en="Copy project link" hi="लिंक कॉपी करें" inline /></Button>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? <Spinner /> : <Icon name="userPlus" size={16} />} <Bi en="Send invite" hi="आमंत्रण भेजें" inline />
            </Button>
          </div>
        </form>
      )}

      {!isOwner && (
        <>
          {status && <p className="m-0 text-sm text-zinc-500 [overflow-wrap:anywhere]">{status.text}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="danger" size="sm" disabled={busy} onClick={leave}><Icon name="logout" size={15} /> <Bi en="Leave project" hi="प्रोजेक्ट छोड़ें" inline /></Button>
            <Button variant="ghost" size="sm" onClick={copyLink}><Icon name="link" size={15} /> <Bi en="Copy project link" hi="लिंक कॉपी करें" inline /></Button>
          </div>
        </>
      )}
    </div>
  );
}

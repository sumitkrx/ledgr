import { useState } from 'react';
import Bi, { BiText } from './Bi';
import { arrayRemove, arrayUnion, deleteField, doc, FieldPath, updateDoc } from 'firebase/firestore';
import { EMAIL_RE, inviteKey, normEmail, ROLE_HI, ROLE_LABEL } from './invites';
import { db } from './firebase';
import Icon from './Icon';
import { initials } from './utils';

// "People" panel on a project: everyone sees who's in; the owner can invite, change roles and remove.
export default function Members({ user, project, role }) {
  const isOwner = role === 'owner';
  const [email, setEmail] = useState('');
  const [newRole, setNewRole] = useState('editor');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // { tone: 'ok' | 'err', text }
  const ref = doc(db, 'projects', project.id);

  const people = project.people || {};
  const members = (project.members || []).map((uid) => ({
    uid,
    name: people[uid]?.name || 'Unknown',
    email: people[uid]?.email || '',
    role: uid === project.ownerId ? 'owner' : project.roles?.[uid] === 'viewer' ? 'viewer' : 'editor',
  })).sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : a.name.localeCompare(b.name)));
  const invites = Object.entries(project.invites || {});

  async function run(fn, okText) {
    setBusy(true);
    setStatus(null);
    try { await fn(); if (okText) setStatus({ tone: 'ok', text: okText }); }
    catch (e) { setStatus({ tone: 'err', text: `${e.code || 'error'}: ${e.message}` }); }
    finally { setBusy(false); }
  }

  function invite(e) {
    e.preventDefault();
    const addr = normEmail(email);
    if (!EMAIL_RE.test(addr)) return setStatus({ tone: 'err', text: 'Enter a valid email address · सही ईमेल लिखें' });
    if (members.some((m) => normEmail(m.email) === addr)) return setStatus({ tone: 'err', text: 'Already in this project · पहले से जुड़े हैं' });
    run(async () => {
      await updateDoc(ref, inviteKey(addr), newRole, 'invitedEmails', arrayUnion(addr));
      setEmail('');
    }, `Invited ${addr}. They'll see it when they sign in with this email.`);
  }

  const cancelInvite = (addr) => run(() => updateDoc(ref, inviteKey(addr), deleteField(), 'invitedEmails', arrayRemove(addr)));
  const changeRole = (uid, r) => run(() => updateDoc(ref, new FieldPath('roles', uid), r));
  const remove = (m) => {
    if (!confirm(`Remove ${m.name} from this project?`)) return;
    run(() => updateDoc(ref, 'members', arrayRemove(m.uid), new FieldPath('roles', m.uid), deleteField(), new FieldPath('people', m.uid), deleteField()));
  };
  const leave = () => {
    if (!confirm('Leave this project? You will lose access until someone invites you again.')) return;
    run(async () => {
      await updateDoc(ref, 'members', arrayRemove(user.uid), new FieldPath('roles', user.uid), deleteField(), new FieldPath('people', user.uid), deleteField());
      location.hash = '';
    });
  };

  function copyLink() {
    const link = location.origin + location.pathname + '#/p/' + project.id;
    navigator.clipboard?.writeText(link).then(
      () => setStatus({ tone: 'ok', text: 'Link copied · लिंक कॉपी हुआ' }),
      () => setStatus({ tone: 'err', text: link }),
    );
  }

  return (
    <section className="card card-pad members stack">
      <div className="members-head">
        <h2><Bi en="People" hi="लोग" /></h2>
        {isOwner && invites.length > 0 && <span className="badge pending"><Bi en={`${invites.length} invited`} hi={`${invites.length} आमंत्रित`} inline /></span>}
      </div>

      <ul className="member-list">
        {members.map((m) => (
          <li key={m.uid} className="member-row">
            <span className="avatar">{initials(m.name)}</span>
            <div className="member-info">
              <b>{m.name}{m.uid === user.uid && <span className="faint"> (you)</span>}</b>
              {m.email && <span className="small muted">{m.email}</span>}
            </div>
            {isOwner && m.role !== 'owner' ? (
              <>
                <select className="input input-sm" value={m.role} disabled={busy} onChange={(e) => changeRole(m.uid, e.target.value)} aria-label={`Role for ${m.name}`}>
                  <option value="editor">Can edit · बदल सकते हैं</option>
                  <option value="viewer">View only · सिर्फ़ देखें</option>
                </select>
                <button className="btn btn-ghost btn-sm btn-danger" disabled={busy} onClick={() => remove(m)} title="Remove" aria-label={`Remove ${m.name}`}>
                  <Icon name="x" size={16} />
                </button>
              </>
            ) : (
              <span className={'badge ' + (m.role === 'owner' ? 'accent' : 'neutral')}><Bi en={ROLE_LABEL[m.role]} hi={ROLE_HI[m.role]} inline /></span>
            )}
          </li>
        ))}
        {isOwner && invites.map(([addr, r]) => (
          <li key={addr} className="member-row invited">
            <span className="avatar"><Icon name="mail" size={15} /></span>
            <div className="member-info">
              <b>{addr}</b>
              <span className="small muted"><Bi en={`Invited · ${ROLE_LABEL[r] || ROLE_LABEL.editor}`} hi="आमंत्रण भेजा" inline /></span>
            </div>
            <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => cancelInvite(addr)}>
              <Bi en="Cancel" hi="रद्द करें" inline />
            </button>
          </li>
        ))}
      </ul>

      {isOwner && (
        <form className="invite-form" onSubmit={invite}>
          <label className="field">
            <span className="field-label"><Bi en="Invite by email" hi="ईमेल से जोड़ें" /></span>
            <div className="invite-row">
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" autoComplete="off" required />
              <select className="input" value={newRole} onChange={(e) => setNewRole(e.target.value)} aria-label="Role">
                <option value="editor">Can edit · बदल सकते हैं</option>
                <option value="viewer">View only · सिर्फ़ देखें</option>
              </select>
              <button className="btn btn-primary" disabled={busy}>
                {busy ? <span className="spinner sm on-dark" /> : <Icon name="userPlus" size={16} />} <Bi en="Invite" hi="जोड़ें" inline />
              </button>
            </div>
          </label>
          <BiText className="small muted" style={{ margin: 0 }}
            hi="वे इसी ईमेल के Google खाते से लॉग इन करके आमंत्रण स्वीकार करेंगे"
            en="They accept it by signing in with the Google account for this email. Share the app link with them." />
          <button type="button" className="btn btn-sm" onClick={copyLink}><Icon name="link" size={15} /> <Bi en="Copy project link" hi="लिंक कॉपी करें" inline /></button>
        </form>
      )}

      {!isOwner && (
        <button className="btn btn-sm btn-ghost btn-danger leave-btn" disabled={busy} onClick={leave}>
          <Icon name="logout" size={15} /> <Bi en="Leave project" hi="प्रोजेक्ट छोड़ें" inline />
        </button>
      )}

      {status && <p className={'form-status ' + status.tone} role="status">{status.text}</p>}
    </section>
  );
}

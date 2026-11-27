import { useEffect, useState } from 'react';
import Bi from './Bi';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { PROJECT_TYPES, TYPE_TONE, TYPE_ICON } from './utils';
import Expenses from './Expenses';
import MoveOldEntries from './MoveOldEntries';
import Icon from './Icon';
import Members from './Members';
import { acceptInvite, declineInvite, normEmail, ROLE_LABEL, ROLE_HI } from './invites';

export default function ProjectPage({ user, projectId }) {
  const [project, setProject] = useState(undefined); // undefined = loading, null = doesn't exist
  const [error, setError] = useState(null);
  const [showPeople, setShowPeople] = useState(false);

  useEffect(() => {
    setProject(undefined);
    setError(null);
    return onSnapshot(
      doc(db, 'projects', projectId),
      (snap) => setProject(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      setError // e.g. permission-denied if you're not a member
    );
  }, [projectId]);

  const back = <a href="#" className="back"><Icon name="back" size={16} /> <Bi en="All projects" hi="सभी प्रोजेक्ट" inline /></a>;
  const problem = (title, text) => (
    <>{back}
      <div className="card empty">
        <div className="empty-icon"><Icon name="alert" size={26} /></div>
        <h3>{title}</h3><p>{text}</p>
      </div>
    </>
  );

  if (error) return problem(<Bi en="Can't open this project" hi="यह प्रोजेक्ट नहीं खुल सका" />, `You may not have access (${error.code}).`);
  if (project === undefined) return (
    <>{back}
      <div className="skeleton" style={{ height: 56, width: 280, marginBottom: 20 }} />
      <div className="stats">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 96 }} />)}</div>
    </>
  );
  if (project === null) return problem(<Bi en="Project not found" hi="प्रोजेक्ट नहीं मिला" />, "This project doesn't exist any more.");

  // opened the link before accepting the invite
  if (!project.members?.includes(user.uid)) {
    const r = project.invites?.[normEmail(user.email || '')] === 'viewer' ? 'viewer' : 'editor';
    const from = project.people?.[project.ownerId]?.name || 'Someone';
    const answer = (fn) => fn(project, user).then(() => { if (fn === declineInvite) location.hash = ''; }, setError);
    return (
      <>{back}
        <div className="card empty">
          <div className="empty-icon"><Icon name="mail" size={26} /></div>
          <h3>{project.name}</h3>
          <p><Bi en={`${from} invited you · ${ROLE_LABEL[r]}`} hi={`${from} ने आपको जोड़ा · ${ROLE_HI[r]}`} /></p>
          <div className="invite-actions">
            <button className="btn btn-primary" onClick={() => answer(acceptInvite)}><Icon name="check" size={16} /> <Bi en="Join project" hi="प्रोजेक्ट से जुड़ें" inline /></button>
            <button className="btn btn-ghost" onClick={() => answer(declineInvite)}><Bi en="Decline" hi="मना करें" inline /></button>
          </div>
        </div>
      </>
    );
  }

  const role = project.ownerId === user.uid ? 'owner' : project.roles?.[user.uid] || '';
  const people = project.members?.length || 1;
  const pendingInvites = Object.keys(project.invites || {}).length;

  return (
    <>
      {back}
      <div className="project-head">
        <span className={'type-icon tone-' + (TYPE_TONE[project.type] || 7)}>
          <Icon name={TYPE_ICON[project.type] || 'folder'} size={22} />
        </span>
        <div>
          <h1 className="project-title">{project.name}</h1>
          <div className="project-sub">
            <span><Bi en={PROJECT_TYPES[project.type]?.label || 'Other'} hi={PROJECT_TYPES[project.type]?.hi || 'अन्य'} inline /></span>
            <span className="faint">·</span>
            <span className="meta-item"><Icon name="users" size={14} /> <Bi en={`${people} ${people === 1 ? 'person' : 'people'}`} hi={`${people} लोग`} inline /></span>
            {ROLE_LABEL[role] && <span className={'badge ' + (role === 'owner' ? 'accent' : 'neutral')}><Bi en={ROLE_LABEL[role]} hi={ROLE_HI[role]} inline /></span>}
          </div>
        </div>
        <button className={'btn people-btn' + (showPeople ? ' on' : '')} onClick={() => setShowPeople((v) => !v)} aria-expanded={showPeople}>
          <Icon name={role === 'owner' ? 'userPlus' : 'users'} size={16} />
          <Bi en={role === 'owner' ? 'Share' : 'People'} hi={role === 'owner' ? 'साझा करें' : 'लोग'} inline />
          {role === 'owner' && pendingInvites > 0 && <span className="count">{pendingInvites}</span>}
        </button>
      </div>
      {showPeople && <Members user={user} project={project} role={role} />}
      {role === 'owner' && <MoveOldEntries projectId={project.id} />}
      <Expenses user={user} project={project} role={role} />
    </>
  );
}

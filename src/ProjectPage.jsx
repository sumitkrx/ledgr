import { useEffect, useState } from 'react';
import Bi from './Bi';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { PROJECT_TYPES, TYPE_TONE, TYPE_ICON } from './utils';
import Expenses from './Expenses';
import MoveOldEntries from './MoveOldEntries';
import Icon from './Icon';

const ROLE_LABEL = { owner: 'Owner', editor: 'Can edit', viewer: 'View only' };
const ROLE_HI = { owner: 'मालिक', editor: 'बदल सकते हैं', viewer: 'सिर्फ़ देखें' };

export default function ProjectPage({ user, projectId }) {
  const [project, setProject] = useState(undefined); // undefined = loading, null = doesn't exist
  const [error, setError] = useState(null);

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

  const role = project.ownerId === user.uid ? 'owner' : project.roles?.[user.uid] || '';
  const people = project.members?.length || 1;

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
      </div>
      {role === 'owner' && <MoveOldEntries projectId={project.id} />}
      <Expenses user={user} project={project} role={role} />
    </>
  );
}

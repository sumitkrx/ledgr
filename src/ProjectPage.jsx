import { useEffect, useState } from 'react';
import Bi from './Bi';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { PROJECT_TYPES, TYPE_ICON } from './utils';
import Expenses from './Expenses';
import MoveOldEntries from './MoveOldEntries';
import Icon from './Icon';
import Members from './Members';
import { toast } from './notify';
import { acceptInvite, declineInvite, normEmail, ROLE_LABEL, ROLE_HI } from './invites';
import { Badge, Button, Dialog, EmptyState, Skeleton } from './ui';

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
      setError, // e.g. permission-denied if you're not a member
    );
  }, [projectId]);

  const back = (
    <a href="#" className="mb-5 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20">
      <Icon name="back" size={16} /> <Bi en="All projects" hi="सभी प्रोजेक्ट" inline />
    </a>
  );

  if (error) return <>{back}<EmptyState icon="alert" title={<Bi en="Can't open this project" hi="यह प्रोजेक्ट नहीं खुल सका" />} text={`You may not have access (${error.code}).`} /></>;
  if (project === undefined) return (
    <>{back}
      <Skeleton className="mb-6 h-14 w-72 rounded-2xl" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5">
        <Skeleton className="col-span-2 h-64 md:col-span-6 lg:row-span-2 lg:h-auto" />
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 md:col-span-3" />)}
      </div>
    </>
  );
  if (project === null) return <>{back}<EmptyState icon="alert" title={<Bi en="Project not found" hi="प्रोजेक्ट नहीं मिला" />} text="This project doesn't exist any more." /></>;

  // opened the link before accepting the invite
  if (!project.members?.includes(user.uid)) {
    const r = project.invites?.[normEmail(user.email || '')] === 'viewer' ? 'viewer' : 'editor';
    const from = project.people?.[project.ownerId]?.name || 'Someone';
    const answer = (fn) => fn(project, user).then(() => {
      if (fn === declineInvite) { toast.info('आमंत्रण मना किया', `Declined “${project.name}”`); location.hash = ''; }
      else toast.success(`“${project.name}” से जुड़ गए`, `Joined “${project.name}”`);
    }, (err) => toast.fail('जवाब नहीं भेजा जा सका', err));
    return (
      <>{back}
        <EmptyState
          icon="mail"
          title={project.name}
          text={<Bi en={`${from} invited you · ${ROLE_LABEL[r]}`} hi={`${from} ने आपको जोड़ा · ${ROLE_HI[r]}`} />}
          action={
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button variant="ghost" onClick={() => answer(declineInvite)}><Bi en="Decline" hi="मना करें" inline /></Button>
              <Button variant="primary" onClick={() => answer(acceptInvite)}><Icon name="check" size={16} /> <Bi en="Join project" hi="प्रोजेक्ट से जुड़ें" inline /></Button>
            </div>
          }
        />
      </>
    );
  }

  const role = project.ownerId === user.uid ? 'owner' : project.roles?.[user.uid] || '';
  const people = project.members?.length || 1;
  const pendingInvites = Object.keys(project.invites || {}).length;
  const type = PROJECT_TYPES[project.type] || PROJECT_TYPES.other;

  return (
    <>
      {back}
      <header className="mb-6 flex flex-wrap items-center gap-4 sm:mb-8">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-zinc-700 ring-1 ring-black/[0.06] shadow-[inset_0_1px_0_#fff,0_1px_2px_rgb(16_24_40/0.04)]">
          <Icon name={TYPE_ICON[project.type] || 'folder'} size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 [overflow-wrap:anywhere] sm:text-3xl">{project.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-zinc-500">
            <Bi en={type.label} hi={type.hi} inline />
            <span className="hidden text-zinc-300 sm:inline">/</span>
            <span className="flex items-center gap-1.5"><Icon name="users" size={14} /> <Bi en={`${people} ${people === 1 ? 'person' : 'people'}`} hi={`${people} लोग`} inline /></span>
            {ROLE_LABEL[role] && <Badge tone={role === 'owner' ? 'indigo' : 'neutral'}><Bi en={ROLE_LABEL[role]} hi={ROLE_HI[role]} inline /></Badge>}
          </div>
        </div>
        <Button className="w-full sm:w-auto" onClick={() => setShowPeople(true)}>
          <Icon name={role === 'owner' ? 'userPlus' : 'users'} size={16} />
          <Bi en={role === 'owner' ? 'Share' : 'People'} hi={role === 'owner' ? 'साझा करें' : 'लोग'} inline />
          {role === 'owner' && pendingInvites > 0 && <span className="num rounded-full bg-indigo-50 px-1.5 text-xs font-semibold text-indigo-600">{pendingInvites}</span>}
        </Button>
      </header>

      {role === 'owner' && <MoveOldEntries projectId={project.id} />}
      <Expenses user={user} project={project} role={role} />

      <Dialog open={showPeople} onClose={() => setShowPeople(false)} title={<Bi en={role === 'owner' ? 'Share this project' : 'People'} hi={role === 'owner' ? 'प्रोजेक्ट साझा करें' : 'लोग'} />}>
        <Members user={user} project={project} role={role} />
      </Dialog>
    </>
  );
}

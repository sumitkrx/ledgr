import { useEffect, useState } from 'react';
import Bi, { BiText } from './Bi';
import { addDoc, collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { PROJECT_TYPES, TYPE_TONE, TYPE_ICON } from './utils';
import Icon from './Icon';

export default function Projects({ user }) {
  const [projects, setProjects] = useState(null); // null = loading
  const [error, setError] = useState(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('construction');
  const [saving, setSaving] = useState(false);

  // only projects where I'm in "members" (the rules refuse anything else)
  useEffect(() => {
    const q = query(collection(db, 'projects'), where('members', 'array-contains', user.uid));
    return onSnapshot(
      q,
      (snap) => setProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.created - a.created)),
      setError
    );
  }, [user.uid]);

  async function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setSaving(true);
    try {
      const ref = await addDoc(collection(db, 'projects'), {
        name: name.trim(),
        type,
        ownerId: user.uid,
        created: Date.now(),
        members: [user.uid],
        roles: {},                                   // other people's roles (Step 6b)
        people: { [user.uid]: { name: user.displayName, email: user.email } },
      });
      setName('');
      location.hash = '#/p/' + ref.id;               // open the new project
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  const firstName = user.displayName?.split(' ')[0];

  return (
    <div className="projects-layout">
      <section>
        <div className="section-head">
          <div>
            <div className="eyebrow"><span lang="hi">नमस्ते{firstName ? `, ${firstName}` : ''}</span> <span className="bi-en-inline">Welcome</span></div>
            <h2><Bi en="Your projects" hi="आपके प्रोजेक्ट" /></h2>
          </div>
          {projects?.length > 0 && <span className="badge neutral"><Bi en={`${projects.length} total`} hi="कुल" inline /></span>}
        </div>

        {error && (
          <div className="alert error" role="alert"><Icon name="alert" size={16} /><div><b>{error.code}</b> {error.message}</div></div>
        )}

        {projects === null && (
          <div className="project-grid">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 148 }} />)}
          </div>
        )}

        {projects?.length === 0 && (
          <div className="card empty">
            <div className="empty-icon"><Icon name="folder" size={26} /></div>
            <h3><Bi en="No projects yet" hi="अभी कोई प्रोजेक्ट नहीं" /></h3>
            <BiText hi="खर्च लिखना शुरू करने के लिए पहला प्रोजेक्ट बनाएँ" en="Create your first project to start tracking expenses." />
          </div>
        )}

        {projects?.length > 0 && (
          <div className="project-grid">
            {projects.map((p, i) => {
              const role = p.ownerId === user.uid ? 'Owner' : p.roles?.[user.uid] === 'viewer' ? 'View only' : 'Can edit';
              const roleHi = { Owner: 'मालिक', 'View only': 'सिर्फ़ देखें', 'Can edit': 'बदल सकते हैं' }[role];
              const people = p.members.length;
              return (
                <a key={p.id} className="card project-card" href={'#/p/' + p.id} style={{ '--i': Math.min(i, 8) }}>
                  <div className="project-card-top">
                    <span className={'type-icon tone-' + (TYPE_TONE[p.type] || 7)}>
                      <Icon name={TYPE_ICON[p.type] || 'folder'} size={20} />
                    </span>
                    <span className={'badge ' + (role === 'Owner' ? 'accent' : 'neutral')}><Bi en={role} hi={roleHi} inline /></span>
                  </div>
                  <div>
                    <strong>{p.name}</strong>
                    <span className="meta-line"><Bi en={PROJECT_TYPES[p.type]?.label || 'Other'} hi={PROJECT_TYPES[p.type]?.hi || 'अन्य'} inline /></span>
                  </div>
                  <div className="project-card-foot">
                    <span className="meta-line"><Icon name="users" size={15} /> <Bi en={`${people} ${people === 1 ? 'person' : 'people'}`} hi={`${people} लोग`} inline /></span>
                    <Icon name="chevron" size={18} className="go" />
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </section>

      <form onSubmit={create} className="card card-pad new-project stack">
        <div>
          <h2><Bi en="New project" hi="नया प्रोजेक्ट" /></h2>
          <BiText className="muted small" style={{ margin: 0 }} hi="सही खर्च श्रेणियों के लिए प्रकार चुनें" en="Pick a type to get the right expense categories." />
        </div>
        <label className="field">
          <span className="field-label"><Bi en="Project name" hi="प्रोजेक्ट का नाम" /></span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="जैसे घर, प्लॉट 42 · e.g. Ghar, Plot 42" maxLength={80} required />
        </label>
        <div className="field" role="radiogroup" aria-label="Project type">
          <span className="field-label"><Bi en="Type" hi="प्रकार" /></span>
          <div className="type-grid">
            {Object.entries(PROJECT_TYPES).map(([id, t]) => (
              <button
                key={id} type="button" role="radio" aria-checked={type === id}
                className={'type-option' + (type === id ? ' on' : '')}
                onClick={() => setType(id)}
              >
                <Icon name={TYPE_ICON[id]} size={16} /> <Bi en={t.label} hi={t.hi} />
              </button>
            ))}
          </div>
        </div>
        <button className="btn btn-primary btn-lg btn-block" disabled={saving}>
          {saving ? <span className="spinner sm on-dark" /> : <Icon name="plus" size={18} />} {saving ? <Bi en="Creating…" hi="बन रहा है…" inline /> : <Bi en="Create project" hi="प्रोजेक्ट बनाएँ" inline />}
        </button>
      </form>
    </div>
  );
}

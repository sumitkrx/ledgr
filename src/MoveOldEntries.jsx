import { useEffect, useState } from 'react';
import Bi from './Bi';
import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { db, expenseDoc } from './firebase';
import Icon from './Icon';

// Shows only while entries from Steps 2–5 still exist in the old "expenses" list.
export default function MoveOldEntries({ projectId }) {
  const [old, setOld] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    getDocs(collection(db, 'expenses')).then((snap) => setOld(snap.docs)).catch(() => setOld([]));
  }, []);

  if (!old.length) return null;

  async function move() {
    setStatus('Moving…');
    try {
      // a batch is all-or-nothing; max 500 writes, so 200 entries (copy + delete = 400 writes) at a time
      for (let i = 0; i < old.length; i += 200) {
        const batch = writeBatch(db);
        for (const d of old.slice(i, i + 200)) {
          batch.set(expenseDoc(projectId, d.id), d.data());
          batch.delete(d.ref);
        }
        await batch.commit();
      }
      setOld([]);
      setStatus('');
    } catch (e) {
      setStatus('✗ ' + e.code + ': ' + e.message);
    }
  }

  return (
    <div className="alert notice">
      <Icon name="alert" size={16} />
      <span style={{ flex: 1 }}><Bi hi={`प्रोजेक्ट से पहले की ${old.length} पुरानी एंट्री हैं`} en={`You have ${old.length} entries from before projects existed.`} /></span>
      <button className="btn btn-sm" onClick={move}><Bi en="Move them into this project" hi="इस प्रोजेक्ट में ले जाएँ" inline /></button>
      {status && <span className="muted small">{status}</span>}
    </div>
  );
}

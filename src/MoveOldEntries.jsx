import { useEffect, useState } from 'react';
import Bi from './Bi';
import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { db, expenseDoc } from './firebase';
import Icon from './Icon';
import { toast } from './notify';
import { Button, Spinner } from './ui';

// Shows only while entries from Steps 2–5 still exist in the old "expenses" list.
export default function MoveOldEntries({ projectId }) {
  const [old, setOld] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    getDocs(collection(db, 'expenses')).then((snap) => setOld(snap.docs)).catch(() => setOld([]));
  }, []);

  if (!old.length) return null;

  async function move() {
    setStatus('moving');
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
      toast.success(`${old.length} एंट्री इस प्रोजेक्ट में आ गईं`, 'Old entries moved');
      setOld([]);
      setStatus('');
    } catch (e) {
      setStatus('');
      toast.fail('एंट्री नहीं ले जा सके', e);
    }
  }

  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-600/20">
      <Icon name="alert" size={16} className="text-amber-600" />
      <span className="min-w-0 flex-1 basis-56"><Bi hi={`प्रोजेक्ट से पहले की ${old.length} पुरानी एंट्री हैं`} en={`You have ${old.length} entries from before projects existed.`} /></span>
      <Button size="sm" onClick={move} disabled={status === 'moving'}>
        {status === 'moving' && <Spinner />} <Bi en="Move them into this project" hi="इस प्रोजेक्ट में ले जाएँ" inline />
      </Button>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

// Text size options. The whole UI is sized in rem, so changing the root size scales every text.
export const FONT_SIZES = [
  { id: 'sm', px: 14, hi: 'छोटा', en: 'Small' },
  { id: 'md', px: 16, hi: 'सामान्य', en: 'Default' },
  { id: 'lg', px: 18, hi: 'बड़ा', en: 'Large' },
  { id: 'xl', px: 20, hi: 'बहुत बड़ा', en: 'Extra large' },
];
const DEFAULT = 'md';
const LAST_KEY = 'khatasquad:fontSize:last';          // used before anyone signs in (keys keep the app's old name so saved sizes survive the rename)
const userKey = (uid) => `khatasquad:fontSize:${uid}`; // each user's choice cached on this device
const prefsDoc = (uid) => doc(db, 'users', uid);       // each user's choice in Firestore (follows them to any device)

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage blocked: still works for this visit */ }
}
const valid = (id) => (FONT_SIZES.some((s) => s.id === id) ? id : null);

function apply(id) {
  const size = FONT_SIZES.find((s) => s.id === id) || FONT_SIZES[1];
  document.documentElement.style.fontSize = size.px + 'px';
}

// Picks up the user's saved size and saves changes for that user.
// The local copy makes the first paint instant; Firestore keeps it the same on every device.
// sync: 'local' (not signed in) | 'loading' | 'saving' | 'synced' | 'error' (kept on this device only)
export function useFontSize(user) {
  const uid = user?.uid;
  const [size, setSize] = useState(() => valid(read(LAST_KEY)) || DEFAULT);
  const [loadedFor, setLoadedFor] = useState(null);
  const [sync, setSync] = useState('local');
  const changedLocally = useRef(false); // the user picked a size before Firestore answered: theirs wins
  const saveTimer = useRef(null);

  // when a different user signs in, switch to their cached size straight away
  // (adjusting state during render, no effect needed)
  if (uid && loadedFor !== uid) {
    setLoadedFor(uid);
    setSync('loading');
    const cached = valid(read(userKey(uid)));
    if (cached && cached !== size) setSize(cached);
  }
  if (!uid && loadedFor) { setLoadedFor(null); setSync('local'); }

  // then fetch the size saved in their account (it may have been changed on another device)
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    changedLocally.current = false;
    getDoc(prefsDoc(uid))
      .then((snap) => {
        if (cancelled) return;
        const remote = valid(snap.exists() ? snap.data().fontSize : null);
        if (remote && !changedLocally.current) {
          setSize(remote);
          write(userKey(uid), remote);
          write(LAST_KEY, remote);
        }
        setSync('synced');
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('Could not load text size from your account', err);
        setSync('error');
      });
    return () => { cancelled = true; };
  }, [uid]);

  useEffect(() => { apply(size); }, [size]);
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  function change(id) {
    setSize(id);
    write(LAST_KEY, id);
    if (!uid) return;
    write(userKey(uid), id);
    changedLocally.current = true;

    // wait a moment so tapping अ+ several times saves only once
    setSync('saving');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      setDoc(prefsDoc(uid), { fontSize: id, updated: Date.now() }, { merge: true })
        .then(() => setSync('synced'))
        .catch((err) => {
          console.warn('Could not save text size to your account', err);
          setSync('error');
        });
    }, 600);
  }

  return [size, change, sync];
}

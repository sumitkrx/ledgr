import { useEffect, useState } from 'react';
import { LazyMotion, MotionConfig, m } from 'motion/react';
import Bi, { BiText } from './Bi';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Projects from './Projects';
import ProjectPage from './ProjectPage';
import Icon, { BrandMark } from './Icon';
import { FontSizePicker } from './FontSize';
import { useFontSize } from './useFontSize';
import { Toaster } from './Toast';
import { Avatar, Button, Spinner, Tile } from './ui';
import { EASE } from './tokens';

const loadMotion = () => import('./motionFeatures').then((mod) => mod.default);

// keeps track of the part after # in the address bar
function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => { setHash(location.hash); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const hash = useHash();
  const [fontSize, setFontSize, fontSync] = useFontSize(user);
  const projectId = hash.startsWith('#/p/') ? hash.slice(4) : null;

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  async function signIn() {
    setError(null);
    setBusy(true);
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (e) { if (e.code !== 'auth/popup-closed-by-user') setError(e); }
    finally { setBusy(false); }
  }

  return (
    <LazyMotion features={loadMotion} strict>
      <MotionConfig reducedMotion="user">
        <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-canvas/80 backdrop-blur-xl backdrop-saturate-150">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <a href="#" className="group flex items-center gap-2.5 rounded-xl text-[1.0625rem] font-semibold tracking-tight text-zinc-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20">
              <BrandMark size={28} className="transition-transform duration-300 ease-out-soft group-hover:-rotate-6" />
              Ledgr
            </a>
            <div className="flex items-center gap-1 sm:gap-2">
              <FontSizePicker size={fontSize} onChange={setFontSize} sync={fontSync} />
              {user && (
                <>
                  <span className="mx-1 hidden h-5 w-px bg-black/10 sm:block" />
                  <Avatar name={user.displayName || ''} src={user.photoURL} className="size-7" />
                  <span className="hidden text-sm font-medium text-zinc-600 md:inline">{user.displayName}</span>
                  <Button variant="ghost" size="sm" onClick={() => { location.hash = ''; signOut(auth); }} title="Sign out" aria-label="Sign out">
                    <Icon name="logout" size={16} />
                    <span className="hidden sm:inline"><Bi en="Sign out" hi="लॉग आउट" inline /></span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-32 pt-6 sm:px-6 sm:pt-8">
          {user === undefined && (
            <div className="grid min-h-[60dvh] place-items-center" aria-label="Loading">
              <div className="flex flex-col items-center gap-4 text-sm text-zinc-500">
                <m.div animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}>
                  <BrandMark size={48} />
                </m.div>
                <span className="flex items-center gap-2"><Spinner /> <Bi hi="लोड हो रहा है…" en="Loading" inline /></span>
              </div>
            </div>
          )}
          {user === null && <SignIn onSignIn={signIn} busy={busy} error={error} />}
          {user && (
            <m.div
              key={projectId || 'home'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              {projectId ? <ProjectPage user={user} projectId={projectId} /> : <Projects user={user} />}
            </m.div>
          )}
        </main>
        <Toaster />
      </MotionConfig>
    </LazyMotion>
  );
}

/* ---------- sign in: hero tile + three feature tiles that each show the feature ---------- */
function SignIn({ onSignIn, busy, error }) {
  return (
    <section className="mx-auto grid min-h-[calc(100dvh-9rem)] max-w-5xl content-center gap-4 lg:grid-cols-12 lg:gap-5">
      <Tile className="flex flex-col justify-between gap-10 p-7 sm:p-10 lg:col-span-7 lg:row-span-3">
        <div>
          <BrandMark size={44} />
          <span className="mt-8 inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600">
            <Icon name="wallet" size={13} /> <Bi hi="साझा खाता" en="Shared khata" inline />
          </span>
          <h1 lang="hi" className="mt-4 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">हर रुपये का हिसाब।</h1>
          <p className="mt-2 text-lg font-medium tracking-tight text-zinc-400">Every rupee, accounted for.</p>
          <BiText
            className="mt-5 max-w-md text-[0.9375rem] text-zinc-600"
            hi="घर, शादी, दुकान या यात्रा का साझा खाता"
            en="The shared khata for your house, wedding, shop or trip."
          />
        </div>
        <div className="flex flex-col gap-4">
          <Button variant="primary" size="lg" onClick={onSignIn} disabled={busy} className="w-full sm:w-auto sm:self-start sm:px-6">
            {busy ? <Spinner /> : <GoogleLogo />}
            {busy ? <Bi en="Signing in…" hi="लॉग इन हो रहा है…" inline /> : <Bi en="Continue with Google" hi="Google से जारी रखें" inline />}
          </Button>
          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-600/15">
              <Icon name="error" size={16} className="mt-0.5" />
              <div><b className="font-semibold"><Bi en="Couldn't sign in" hi="लॉग इन नहीं हो सका" inline /></b><br />{error.message}</div>
            </div>
          )}
          <span className="flex items-center gap-2 text-xs text-zinc-400">
            <Icon name="shield" size={14} />
            <Bi hi="मुफ़्त · आपका डेटा आपके खाते में सुरक्षित" en="Free · Your data stays in your account" inline />
          </span>
        </div>
      </Tile>

      <Tile index={1} className="flex flex-col gap-4 p-6 lg:col-span-5">
        <FeatureHead icon="wallet" hi="हर खर्च सेकंडों में लिखें" en="Log every expense in seconds" />
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 ring-1 ring-inset ring-black/[0.04]">
          <div className="min-w-0">
            <div lang="hi" className="truncate text-sm font-medium text-zinc-900">50 बोरी सीमेंट</div>
            <div className="text-xs text-zinc-500">Sharma Traders</div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="num text-sm font-semibold text-zinc-900">₹21,000</span>
            <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-emerald-600"><span className="size-1.5 rounded-full bg-emerald-500" /> Paid</span>
          </div>
        </div>
      </Tile>

      <Tile index={2} className="flex flex-col gap-4 p-6 lg:col-span-5">
        <FeatureHead icon="users" hi="परिवार और ठेकेदार के साथ साझा करें" en="Share with family, contractors and partners" />
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {['SK', 'AR', 'PV', 'MG'].map((t) => (
              <span key={t} className="flex size-8 items-center justify-center rounded-full bg-zinc-100 text-[0.6875rem] font-semibold text-zinc-600 ring-2 ring-white">{t}</span>
            ))}
          </div>
          <span className="text-xs font-medium text-zinc-500">+ <Bi hi="भूमिकाएँ" en="roles: edit or view" inline /></span>
        </div>
      </Tile>

      <Tile index={3} className="flex flex-col gap-4 p-6 lg:col-span-5">
        <FeatureHead icon="translate" hi="हर एंट्री हिंदी और अंग्रेज़ी में" en="Every entry in Hindi and English" />
        <div className="flex items-center gap-2 text-sm">
          <span lang="hi" className="rounded-xl bg-zinc-50 px-3 py-1.5 font-medium text-zinc-900 ring-1 ring-inset ring-black/[0.04]">सरिया</span>
          <Icon name="arrow" size={14} className="rotate-45 text-zinc-400" />
          <span className="rounded-xl bg-zinc-50 px-3 py-1.5 font-medium text-zinc-900 ring-1 ring-inset ring-black/[0.04]">Steel rods</span>
        </div>
      </Tile>
    </section>
  );
}

function FeatureHead({ icon, hi, en }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon name={icon} size={18} /></span>
      <Bi hi={hi} en={en} className="text-[0.9375rem] font-medium text-zinc-900" />
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" className="box-content rounded bg-white p-0.5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

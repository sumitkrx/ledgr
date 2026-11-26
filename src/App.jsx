import { useEffect, useState } from 'react';
import Bi, { BiText } from './Bi';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Projects from './Projects';
import ProjectPage from './ProjectPage';
import Icon, { BrandMark } from './Icon';
import { FontSizePicker } from './FontSize';
import { useFontSize } from './useFontSize';
import { initials } from './utils';
import './App.css';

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
    <>
      <header className="appbar">
        <div className="container appbar-inner">
          <a href="#" className="brand"><BrandMark size={30} /> KhataSquad</a>
          <div className="user-menu">
            <FontSizePicker size={fontSize} onChange={setFontSize} sync={fontSync} />
            {user && (<>
              {user.photoURL
                ? <img className="avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />
                : <span className="avatar">{initials(user.displayName)}</span>}
              <span className="user-name">{user.displayName}</span>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { location.hash = ''; signOut(auth); }}
                title="Sign out"
              >
                <Icon name="logout" size={16} /><span className="hide-sm"><Bi en="Sign out" hi="लॉग आउट" inline /></span>
              </button>
            </>)}
          </div>
        </div>
      </header>

      <main className="container">
        {user === undefined && (
          <div className="center-load" aria-label="Loading">
            <div className="brand-loader"><BrandMark size={56} /></div>
            <div className="loader-dots"><span /><span /><span /></div>
            <p className="loading-text"><Bi hi="लोड हो रहा है…" en="Loading" inline /></p>
          </div>
        )}
        {user === null && <SignIn onSignIn={signIn} busy={busy} error={error} />}
        {user && (
          <div className="page" key={projectId || "home"}>
            {projectId ? <ProjectPage user={user} projectId={projectId} /> : <Projects user={user} />}
          </div>
        )}
      </main>
    </>
  );
}

function SignIn({ onSignIn, busy, error }) {
  const features = [
    { icon: 'wallet', tone: 1, text: 'Log every expense in seconds — paid or pending', hi: 'हर खर्च सेकंडों में लिखें — चुकाया या बाकी' },
    { icon: 'users', tone: 3, text: 'Share a project with family, contractors and partners', hi: 'परिवार, ठेकेदार और साझेदारों के साथ साझा करें' },
    { icon: 'translate', tone: 2, text: 'Entries shown in both Hindi and English', hi: 'हर एंट्री हिंदी और अंग्रेज़ी दोनों में' },
  ];
  return (
    <section className="auth">
      <div className="card auth-card">
        <BrandMark size={52} />
        <h1 lang="hi">हर रुपये का हिसाब।</h1>
        <p className="en-lead">Every rupee, accounted for.</p>
        <BiText className="lead" hi="घर, शादी, दुकान या यात्रा का साझा खाता" en="The shared khata for your house, wedding, shop or trip." />
        <ul className="features">
          {features.map((f) => (
            <li key={f.icon}>
              <span className={'ficon tone-' + f.tone}><Icon name={f.icon} size={18} /></span>
              <Bi en={f.text} hi={f.hi} />
            </li>
          ))}
        </ul>
        <button className="btn btn-primary btn-lg btn-block google-btn" onClick={onSignIn} disabled={busy}>
          {busy ? <span className="spinner sm on-dark" /> : <GoogleLogo />} {busy ? <Bi en="Signing in…" hi="लॉग इन हो रहा है…" inline /> : <Bi en="Continue with Google" hi="Google से जारी रखें" inline />}
        </button>
        {error && (
          <div className="alert error" role="alert">
            <Icon name="alert" size={16} />
            <div><b><Bi en="Couldn't sign in" hi="लॉग इन नहीं हो सका" inline /></b><br />{error.message}</div>
          </div>
        )}
        <BiText className="auth-foot" hi="मुफ़्त · आपका डेटा आपके खाते में सुरक्षित" en="Free to use · Your data stays in your account" />
      </div>
    </section>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style={{ background: '#fff', borderRadius: 4, padding: 2, boxSizing: 'content-box' }}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

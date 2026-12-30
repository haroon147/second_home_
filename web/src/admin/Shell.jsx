/**
 * The staff area of the website: /secondhomeadmin (the one clinic admin) and /secondhomedoctor (doctors).
 * Same logins as the staff app. Who may do what is enforced by the Firestore rules, not by this page.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, friendlyError, niceDate, niceTime, todayYmd, watchDoctorNewest, watchNewest } from './repo';
import { Btn, Field, Input, Loading, UiProvider, useUi } from './ui';
import Logo from '../components/Logo';
import { CloseIcon, MenuIcon } from '../components/Icons';

/** Who is signed in: { user, me } where me is the profile (admin: built in), or null. */
function useStaff(role) {
  const [state, setState] = useState({ ready: false, user: null, me: null });
  useEffect(() => {
    let stopProfile = () => {};
    const stop = onAuthStateChanged(auth, (user) => {
      stopProfile();
      if (!user) return setState({ ready: true, user: null, me: null });
      const isAdmin = user.email === ADMIN_EMAIL;
      if (role === 'admin') {
        return setState({ ready: true, user, me: isAdmin ? { id: user.uid, role: 'admin', name: 'Clinic admin', email: user.email, active: true } : null });
      }
      if (isAdmin) return setState({ ready: true, user, me: null });
      stopProfile = onSnapshot(
        doc(db, 'users', user.uid),
        (d) => {
          const p = d.exists() ? { id: d.id, ...d.data() } : null;
          setState({ ready: true, user, me: p && p.role === 'doctor' && p.active === true ? p : null, blocked: p && p.role === 'doctor' && p.active !== true });
        },
        () => setState({ ready: true, user, me: null }),
      );
    });
    return () => {
      stop();
      stopProfile();
    };
  }, [role]);
  return state;
}

export default function Shell({ role, base, nav, children }) {
  return (
    <UiProvider>
      <Gate role={role} base={base} nav={nav}>
        {children}
      </Gate>
    </UiProvider>
  );
}

function Gate({ role, base, nav, children }) {
  const { ready, user, me, blocked } = useStaff(role);
  useEffect(() => {
    document.title = role === 'admin' ? 'Admin · Second Home' : 'Doctor · Second Home';
  }, [role]);
  if (!ready) return <div className="grid min-h-screen place-items-center bg-cream"><Loading /></div>;
  if (!user) return <SignIn role={role} />;
  if (!me) return <NotAllowed role={role} user={user} blocked={blocked} />;
  return (
    <Layout role={role} base={base} nav={nav} me={me}>
      {typeof children === 'function' ? children(me) : children}
    </Layout>
  );
}

function AuthCard({ role, children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_20%_10%,var(--color-teal-soft),transparent_45%),radial-gradient(circle_at_90%_90%,var(--color-lavender-soft),transparent_45%)] bg-cream p-4">
      <div className="w-full max-w-md rounded-[32px] bg-white p-7 shadow-lift sm:p-9">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={48} />
          <div>
            <strong className="block font-brand text-xl">Second Home</strong>
            <span className="text-sm font-bold text-teal-deep">{role === 'admin' ? 'Admin panel' : 'Doctor panel'}</span>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

function SignIn({ role }) {
  const [email, setEmail] = useState(role === 'admin' ? ADMIN_EMAIL : '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const c = err?.code || '';
      setError(c.includes('invalid') || c.includes('wrong') || c.includes('not-found') ? 'Email or password is not right.' : friendlyError(err));
    }
  };
  return (
    <AuthCard role={role}>
      <h1 className="mb-1 text-2xl">Sign in</h1>
      <p className="mb-5 text-muted">{role === 'admin' ? 'For the clinic admin only.' : 'Use the email and password the clinic admin gave you.'}</p>
      <form className="grid gap-4" onSubmit={submit}>
        <Field label="Email">
          <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password">
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error && <p className="m-0 rounded-xl bg-coral-soft px-3 py-2 font-bold text-coral-deep" role="alert">{error}</p>}
        <Btn type="submit" onClick={undefined} className="w-full">Sign in</Btn>
      </form>
      <p className="mt-5 mb-0 text-center text-sm"><Link to="/">← Back to the website</Link></p>
    </AuthCard>
  );
}

function NotAllowed({ role, user, blocked }) {
  const other = role === 'admin' ? 'doctor' : 'admin';
  return (
    <AuthCard role={role}>
      <h1 className="mb-2 text-2xl">{blocked ? 'Your account is switched off' : 'No access here'}</h1>
      <p className="text-muted">
        {blocked
          ? 'The clinic admin has switched this doctor account off. Please contact them.'
          : <>You are signed in as <strong dir="ltr">{user.email}</strong>, which is not {role === 'admin' ? 'the clinic admin' : 'a doctor'} account.{user.email === ADMIN_EMAIL && role === 'doctor' && <> The admin panel is at <Link to="/secondhomeadmin">/secondhomeadmin</Link>.</>}</>}
      </p>
      <div className="flex flex-wrap gap-2">
        <Btn onClick={() => signOut(auth)}>Sign out</Btn>
        {user.email === ADMIN_EMAIL && role === 'doctor' && <Link className="btn btn-sm border-line bg-white text-ink" to={`/secondhome${other}`}>Open admin panel</Link>}
      </div>
    </AuthCard>
  );
}

function Layout({ role, base, nav, me, children }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  const initials = String(me.name || '?').replace(/^(dr|mr|mrs|ms)\.?\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

  const side = (
    <nav className="flex h-full flex-col gap-1 p-4" aria-label="Panel">
      <Link to={base} className="mb-5 flex items-center gap-3 px-2 text-white no-underline">
        <Logo size={42} />
        <span>
          <strong className="block font-brand text-lg leading-tight">Second Home</strong>
          <small className="font-bold text-sun">{role === 'admin' ? 'Admin panel' : 'Doctor panel'}</small>
        </span>
      </Link>
      {(typeof nav === 'function' ? nav(me) : nav).map(([to, label, icon, badge]) => (
        <NavLink
          key={to}
          to={to}
          end={to === base}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 font-bold no-underline transition-colors ${isActive ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/10 hover:text-white'}`
          }
        >
          <span className="w-6 text-center text-lg" aria-hidden="true">{icon}</span>
          <span className="flex-1">{label}</span>
          {badge}
        </NavLink>
      ))}
      <div className="mt-auto rounded-2xl bg-white/10 p-3 text-white">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-135 from-teal to-teal-deep font-extrabold">{initials}</span>
          <span className="min-w-0">
            <strong className="block truncate">{me.name}</strong>
            <small className="block truncate text-white/70" dir="ltr">{me.email}</small>
          </span>
        </div>
        <button type="button" onClick={() => signOut(auth)} className="mt-3 w-full cursor-pointer rounded-xl bg-white/15 py-2 font-bold text-white hover:bg-coral">
          Log out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f6f3ec]">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 bg-ink lg:block">{side}</aside>
      {/* phone / tablet */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 bg-ink px-4 text-white lg:hidden">
        <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="grid size-10 cursor-pointer place-items-center rounded-xl bg-white/10">
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
        <strong className="flex-1 truncate font-brand text-lg">{role === 'admin' ? 'Admin' : 'Doctor'} · Second Home</strong>
        <span className="w-10 shrink-0" aria-hidden="true" />
      </header>
      {/* The one new-booking bell (top-right on every screen size) */}
      <div className="fixed end-4 top-3 z-40 lg:end-8">
        <Inbox role={role} me={me} base={base} />
      </div>
      {open && (
        <div className="fixed inset-0 top-16 z-30 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85vw] overflow-y-auto bg-ink">{side}</aside>
        </div>
      )}
      <div className="lg:ps-64">
        <div className="sticky top-0 z-20 hidden h-16 items-center justify-end gap-3 border-b border-line/60 bg-[#f6f3ec]/90 px-8 backdrop-blur lg:flex">
          <span className="me-auto text-sm font-bold text-muted">{niceDate(todayYmd())}</span>
          <Link to="/" className="text-sm font-bold">View website ↗</Link>
          <span className="w-10" aria-hidden="true" />
        </div>
        <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

/** New-booking alerts while the panel is open (bell + toast + browser notification if allowed). */
function Inbox({ role, me, base }) {
  const { toast } = useUi();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const seen = useRef(new Set());
  const box = useRef(null);

  useEffect(() => {
    // Only bookings made after the panel opened count as new (a booking still being saved has no time yet).
    const openedAt = Date.now();
    const isNew = (b) => !b.createdAt || b.createdAt.toMillis() > openedAt;
    const onData = (list) => {
      const fresh = list.filter((b) => !seen.current.has(b.id) && isNew(b));
      fresh.forEach((b) => {
        seen.current.add(b.id);
        const text = `New booking: ${b.childName} · ${niceDate(b.date)} ${niceTime(b.time)}${role === 'admin' ? ` · ${b.doctorName}` : ''}`;
        toast(text);
        if ('Notification' in window && Notification.permission === 'granted') new Notification('Second Home', { body: text });
      });
      if (fresh.length) setItems((x) => [...fresh, ...x].slice(0, 20));
    };
    return role === 'admin' ? watchNewest(onData) : watchDoctorNewest(me.id, onData);
  }, [role, me.id, toast]);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-label={`New bookings: ${items.length}`}
        onClick={() => {
          setOpen((o) => !o);
          if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
        }}
        className="relative grid size-10 cursor-pointer place-items-center rounded-xl bg-white text-lg shadow-soft"
      >
        🔔
        {items.length > 0 && <span className="absolute -end-1 -top-1 rounded-full bg-coral px-1.5 text-xs font-extrabold text-white">{items.length}</span>}
      </button>
      {open && (
        <div className="absolute end-0 top-12 z-50 w-80 max-w-[90vw] rounded-2xl bg-white p-2 text-ink shadow-lift">
          <p className="m-0 px-3 py-2 text-sm font-extrabold text-muted">New since you opened the panel</p>
          {items.length === 0 && <p className="m-0 px-3 pb-3 text-sm text-muted">Nothing new yet. New bookings appear here straight away.</p>}
          {items.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(`${base}/bookings/${b.id}`);
              }}
              className="block w-full cursor-pointer rounded-xl px-3 py-2 text-start hover:bg-cream"
            >
              <strong className="block">{b.childName}</strong>
              <small className="text-muted">{niceDate(b.date)} · {niceTime(b.time)} · {b.doctorName}</small>
            </button>
          ))}
          {items.length > 0 && (
            <button type="button" className="w-full cursor-pointer rounded-xl px-3 py-2 text-sm font-bold text-teal-deep hover:bg-cream" onClick={() => setItems([])}>
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}

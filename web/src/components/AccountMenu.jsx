import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLang } from '../i18n';
import { useLive } from '../lib/live';
import { signOutParent } from '../lib/submit';

const UserIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);

/** Signed out: a "Sign in" pill. Signed in: avatar + name with a small menu. Always the last item in the header. */
export default function AccountMenu() {
  const { t } = useLang();
  const { user, profile, authReady } = useLive();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        to="/account"
        aria-label={t('account.signIn')}
        className={`flex items-center gap-1.5 rounded-full border-2 border-line bg-white px-3.5 py-2 text-[0.9rem] font-bold text-ink no-underline transition-colors hover:border-teal hover:text-teal-deep ${authReady ? '' : 'opacity-60'}`}
      >
        <UserIcon />
        <span className="max-[520px]:hidden">{t('account.signIn')}</span>
      </Link>
    );
  }

  const name = profile?.name || user.displayName || user.email.split('@')[0];
  const first = name.split(/\s+/)[0];
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('account.signedInAs')} ${name}`}
        onClick={() => setOpen((o) => !o)}
        className={`group flex cursor-pointer items-center gap-2.5 rounded-full border-2 bg-white py-1 ps-1 pe-2.5 shadow-soft transition-all hover:border-teal ${open ? 'border-teal' : 'border-teal/30'}`}
      >
        <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-linear-135 from-teal to-teal-deep font-[Nunito] text-[0.85rem] font-extrabold tracking-wide text-white" aria-hidden="true">
          {initials || '?'}
          <span className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full border-2 border-white bg-leaf" />
        </span>
        <span className="flex flex-col text-start leading-tight max-[520px]:hidden">
          <span className="max-w-[8.5rem] truncate text-[0.92rem] font-extrabold text-ink">{first}</span>
          <small className="text-[0.7rem] font-bold text-teal-deep">{t('account.title')}</small>
        </span>
        <svg className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div role="menu" className="absolute end-0 top-[calc(100%+10px)] z-50 w-72 overflow-hidden rounded-3xl border border-line bg-white shadow-lift">
          <div className="flex items-center gap-3 bg-teal-soft px-4 py-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-linear-135 from-teal to-teal-deep font-[Nunito] font-extrabold text-white" aria-hidden="true">
              {initials}
            </span>
            <div className="min-w-0">
              <small className="block text-[0.72rem] font-bold text-teal-deep">{t('account.signedInAs')}</small>
              <strong className="block truncate">{name}</strong>
              <span className="block truncate text-sm text-muted" dir="ltr">{user.email}</span>
            </div>
          </div>
          <div className="grid p-2">
            {[
              ['/account', t('account.myBookings'), '📋'],
              ['/book', t('account.bookFirst'), '📅'],
            ].map(([to, label, icon]) => (
              <Link key={to} to={to} role="menuitem" className="flex items-center gap-3 rounded-2xl px-3 py-2.5 font-bold text-ink no-underline transition-colors hover:bg-cream">
                <span aria-hidden="true">{icon}</span> {label}
              </Link>
            ))}
            <hr className="my-1 border-line" />
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setOpen(false);
                await signOutParent();
                navigate('/');
              }}
              className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-start font-bold text-coral-deep transition-colors hover:bg-coral-soft"
            >
              <span aria-hidden="true">↩</span> {t('account.signOut')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

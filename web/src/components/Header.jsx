import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useLang } from '../i18n';
import { clinic, waLink } from '../data/clinic';
import AccountMenu from './AccountMenu';
import Logo from './Logo';
import { ArrowIcon, CloseIcon, MenuIcon, PhoneIcon, WhatsAppIcon } from './Icons';

const links = [
  ['/services', 'nav.services', '🧩'],
  ['/team', 'nav.team', '👩‍⚕️'],
  ['/fees', 'nav.fees', '💳'],
  ['/online', 'nav.online', '💻'],
  ['/resources', 'nav.resources', '📚'],
  ['/contact', 'nav.contact', '📍'],
];

// Desktop links (below 1080px the bar switches to the phone menu).
const navLink = ({ isActive }) =>
  `whitespace-nowrap rounded-full px-3.5 py-2 text-[0.95rem] font-bold no-underline transition-colors ${
    isActive ? 'bg-teal text-white' : 'text-ink hover:bg-sun-soft'
  }`;

export function Brand({ light = false }) {
  const { t } = useLang();
  return (
    <Link to="/" className={`group flex min-w-0 shrink items-center gap-2.5 no-underline sm:gap-3 ${light ? 'text-white' : 'text-ink'}`} aria-label="Second Home – home">
      <span className="shrink-0 max-sm:[&_img]:size-11">
        <Logo />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <strong className="truncate font-brand text-[1.15rem] font-semibold sm:text-[1.35rem]">Second Home</strong>
        <small className={`truncate text-[0.72rem] font-bold max-[420px]:hidden ur:leading-[1.8] ${light ? 'text-[#a9b8bc]' : 'text-muted'}`}>{t('brand.tag')}</small>
      </span>
    </Link>
  );
}

function LangButton({ className = '', tabIndex }) {
  const { t, toggle, lang } = useLang();
  return (
    <button
      type="button"
      onClick={toggle}
      tabIndex={tabIndex}
      lang={lang === 'en' ? 'ur' : 'en'}
      aria-label="Switch language"
      className={`shrink-0 cursor-pointer rounded-full border-2 border-line bg-white px-3.5 font-bold transition-colors hover:border-teal ${
        lang === 'en' ? 'pt-0.5 pb-1.5 font-urdu text-[0.9rem]' : 'py-1.5 font-[Nunito]'
      } ${className}`}
    >
      {t('nav.langSwitch')}
    </button>
  );
}

export default function Header() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // While the phone menu is open: the page behind does not scroll, Escape closes it,
  // and it closes by itself if the window grows to desktop width.
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const wide = window.matchMedia('(min-width: 1081px)');
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  const tab = open ? 0 : -1;

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
          open ? 'bg-cream' : 'bg-cream/85 backdrop-blur-md'
        } ${scrolled || open ? 'shadow-[0_6px_24px_-14px_rgb(38_52_60/0.35)]' : ''}`}
      >
        <div className="wrap flex h-[70px] items-center gap-3 sm:h-[78px] sm:gap-5">
          <Brand />

          <nav aria-label="Main" className="mx-auto flex gap-1 max-[1080px]:hidden">
            {links.map(([to, key]) => (
              <NavLink key={to} to={to} className={navLink}>
                {t(key)}
              </NavLink>
            ))}
          </nav>

          <div className="ms-auto flex shrink-0 items-center gap-2 sm:gap-2.5 min-[1081px]:ms-0">
            <LangButton className="max-[480px]:hidden" />
            <Link to="/book" className="btn btn-primary btn-sm max-[1080px]:hidden">
              {t('nav.book')}
            </Link>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="phone-menu"
              aria-label={t('nav.menu')}
              onClick={() => setOpen((o) => !o)}
              className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-[14px] text-white transition-colors min-[1081px]:hidden ${open ? 'bg-coral' : 'bg-ink'}`}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
            {/* Account sits at the far end of the bar */}
            <AccountMenu />
          </div>
        </div>
      </header>

      {/* Phone / tablet menu. It sits outside the header on purpose: the header's blur (backdrop-filter)
          would otherwise trap this fixed panel inside the 70px bar. */}
      <div id="phone-menu" className={`fixed inset-x-0 top-[70px] bottom-0 z-40 sm:top-[78px] min-[1081px]:hidden ${open ? 'visible' : 'invisible'}`} aria-hidden={!open}>
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('nav.menu')}
          onClick={() => setOpen(false)}
          className={`absolute inset-0 cursor-default bg-ink/35 backdrop-blur-[2px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <nav
          aria-label="Main"
          className={`relative max-h-full overflow-y-auto overscroll-contain rounded-b-[32px] bg-cream px-4 pt-3 pb-6 shadow-lift transition duration-300 ease-bounce ${
            open ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
          }`}
        >
          <div className="mx-auto grid max-w-[560px] gap-1.5">
            {links.map(([to, key, icon]) => (
              <NavLink
                key={to}
                to={to}
                tabIndex={tab}
                className={({ isActive }) =>
                  `flex items-center gap-3.5 rounded-2xl px-4 py-3 text-[1.05rem] font-extrabold no-underline transition-colors ${
                    isActive ? 'bg-teal text-white' : 'bg-white text-ink hover:bg-sun-soft'
                  }`
                }
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cream text-lg" aria-hidden="true">{icon}</span>
                <span className="flex-1">{t(key)}</span>
                <ArrowIcon width="18" height="18" />
              </NavLink>
            ))}
            <NavLink to="/concession" tabIndex={tab} className="flex items-center gap-3.5 rounded-2xl px-4 py-3 font-bold text-coral-deep no-underline hover:bg-coral-soft">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-coral-soft text-lg" aria-hidden="true">🤝</span>
              {t('nav.concession')}
            </NavLink>

            <Link to="/book" tabIndex={tab} className="btn btn-primary btn-lg mt-2 w-full">
              {t('nav.book')} <ArrowIcon />
            </Link>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <a href={waLink()} target="_blank" rel="noreferrer" tabIndex={tab} className="btn btn-whatsapp w-full px-3">
                <WhatsAppIcon /> {t('nav.whatsapp')}
              </a>
              <a href={clinic.phoneHref} tabIndex={tab} className="btn btn-light w-full border-line px-3">
                <PhoneIcon /> {t('nav.call')}
              </a>
            </div>
            <div className="mt-2 flex items-center justify-between rounded-2xl bg-white px-4 py-2.5 min-[481px]:hidden">
              <span className="font-bold text-muted">{t('nav.language')}</span>
              <LangButton tabIndex={tab} />
            </div>
          </div>
        </nav>
      </div>
    </>
  );
}

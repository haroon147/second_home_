import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useLang } from '../i18n';
import Logo from './Logo';
import { CloseIcon, MenuIcon } from './Icons';

const links = [
  ['/services', 'nav.services'],
  ['/team', 'nav.team'],
  ['/fees', 'nav.fees'],
  ['/online', 'nav.online'],
  ['/resources', 'nav.resources'],
  ['/contact', 'nav.contact'],
];

const navLink = ({ isActive }) =>
  `rounded-full px-3.5 py-2 text-[0.95rem] font-bold no-underline transition-colors max-[1080px]:rounded-2xl max-[1080px]:px-4 max-[1080px]:py-3.5 max-[1080px]:text-xl ${
    isActive ? 'bg-teal text-white' : 'text-ink hover:bg-sun-soft'
  }`;

export function Brand({ light = false }) {
  const { t } = useLang();
  return (
    <Link to="/" className={`group flex shrink-0 items-center gap-3 no-underline ${light ? 'text-white' : 'text-ink'}`} aria-label="Second Home – home">
      <Logo />
      <span className="flex flex-col leading-tight">
        <strong className="font-brand text-[1.35rem] font-semibold">Second Home</strong>
        <small className={`text-[0.72rem] font-bold max-[420px]:hidden ur:leading-[1.8] ${light ? 'text-[#a9b8bc]' : 'text-muted'}`}>{t('brand.tag')}</small>
      </span>
    </Link>
  );
}

export default function Header() {
  const { t, toggle, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  return (
    <header className={`sticky top-0 z-50 bg-cream/85 backdrop-blur-md transition-shadow duration-300 ${scrolled ? 'shadow-[0_6px_24px_-14px_rgb(38_52_60/0.35)]' : ''}`}>
      <div className="wrap flex h-[78px] items-center gap-5">
        <Brand />

        <nav
          aria-label="Main"
          className={`mx-auto flex gap-1
            max-[1080px]:fixed max-[1080px]:inset-x-0 max-[1080px]:top-[78px] max-[1080px]:bottom-0 max-[1080px]:flex-col max-[1080px]:gap-1.5 max-[1080px]:overflow-y-auto max-[1080px]:bg-cream max-[1080px]:px-4 max-[1080px]:pt-6 max-[1080px]:pb-10 max-[1080px]:transition max-[1080px]:duration-300
            ${open ? '' : 'max-[1080px]:invisible max-[1080px]:-translate-y-2.5 max-[1080px]:opacity-0'}`}
        >
          {links.map(([to, key]) => (
            <NavLink key={to} to={to} className={navLink}>
              {t(key)}
            </NavLink>
          ))}
          <NavLink to="/concession" className={(s) => `${navLink(s)} min-[1081px]:hidden`}>
            {t('nav.concession')}
          </NavLink>
          <Link to="/book" className="btn btn-primary mt-3 self-start min-[1081px]:hidden">
            {t('nav.book')}
          </Link>
        </nav>

        <div className="flex items-center gap-2.5 max-[1080px]:ms-auto">
          <button
            type="button"
            onClick={toggle}
            lang={lang === 'en' ? 'ur' : 'en'}
            aria-label="Switch language"
            className={`cursor-pointer rounded-full border-2 border-line bg-white px-3.5 font-bold transition-colors hover:border-teal ${
              lang === 'en' ? 'pt-0.5 pb-1.5 font-urdu text-[0.9rem]' : 'py-1.5 font-[Nunito]'
            }`}
          >
            {t('nav.langSwitch')}
          </button>
          <Link to="/book" className="btn btn-primary btn-sm max-[1080px]:hidden">
            {t('nav.book')}
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-label={t('nav.menu')}
            onClick={() => setOpen((o) => !o)}
            className="grid size-11 cursor-pointer place-items-center rounded-[14px] bg-ink text-white min-[1081px]:hidden"
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
    </header>
  );
}

import { Link } from 'react-router-dom';
import { useLang } from '../i18n';
import { clinic, waLink } from '../data/clinic';
import { isPlaceholder } from '../lib/text';
import { Brand } from './Header';
import { ClockIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from './Icons';

const heading = 'mb-3.5 text-[1.05rem] text-white';
const list = 'm-0 grid list-none gap-2.5 p-0';
const link = 'text-[#d9e2e4] no-underline hover:text-sun';

export default function Footer() {
  const { t, L } = useLang();
  const contact = [
    [PinIcon, <span key="a">{L(clinic.address)}</span>],
    [PhoneIcon, <a key="p" href={clinic.phoneHref} dir="ltr" className={link}>{clinic.phoneDisplay}</a>],
    !isPlaceholder(clinic.email) && [MailIcon, <span key="m">{clinic.email}</span>],
    [ClockIcon, <span key="h">{L(clinic.hours[0].days)}: {isPlaceholder(L(clinic.hours[0].time)) ? t('common.callToConfirm') : L(clinic.hours[0].time)}</span>],
  ];

  return (
    <footer className="relative mt-20 bg-ink pt-10 text-[#d9e2e4]">
      <svg className="absolute -top-[79px] left-0 h-20 w-full fill-ink" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40c160-40 320-40 480 0s320 40 480 0 320-40 480 0v40H0z" />
      </svg>

      <div className="wrap grid gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <div className="mb-4"><Brand light /></div>
          <p className="max-w-[36ch] opacity-85">{t('footer.about')}</p>
          <a className="btn btn-whatsapp btn-sm" href={waLink()} target="_blank" rel="noreferrer">
            <WhatsAppIcon /> {t('common.whatsapp')}
          </a>
        </div>

        <div>
          <h4 className={heading}>{t('footer.explore')}</h4>
          <ul className={list}>
            <li><Link className={link} to="/services">{t('nav.services')}</Link></li>
            <li><Link className={link} to="/team">{t('nav.team')}</Link></li>
            <li><Link className={link} to="/online">{t('nav.online')}</Link></li>
            <li><Link className={link} to="/resources">{t('nav.resources')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className={heading}>{t('footer.families')}</h4>
          <ul className={list}>
            <li><Link className={link} to="/book">{t('nav.book')}</Link></li>
            <li><Link className={link} to="/fees">{t('nav.fees')}</Link></li>
            <li><Link className={link} to="/concession">{t('nav.concession')}</Link></li>
            <li><Link className={link} to="/contact">{t('nav.contact')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className={heading}>{t('footer.reach')}</h4>
          <ul className={list}>
            {contact.filter(Boolean).map(([Icon, content], i) => (
              <li key={i} className="flex items-start gap-2.5">
                <Icon className="mt-1 w-[18px] shrink-0 text-sun" /> {content}
              </li>
            ))}
          </ul>
          <h4 className={`${heading} mt-6`}>{t('footer.follow')}</h4>
          <div className="flex flex-wrap gap-2">
            {[
              ['Facebook', clinic.social.facebook],
              ['Instagram', clinic.social.instagram],
              ['Marham', clinic.social.marham],
            ].map(([name, href]) => (
              <a key={name} href={href} target="_blank" rel="noreferrer" className={`${link} rounded-full border-[1.5px] border-white/25 px-3.5 py-1.5 text-sm font-bold hover:border-sun`}>
                {name}
              </a>
            ))}
          </div>
          <a className="mt-3.5 inline-block font-bold text-sun no-underline" href={clinic.social.googleReview} target="_blank" rel="noreferrer">
            ★ {t('footer.review')}
          </a>
        </div>
      </div>

      <div className="wrap border-t border-white/10 pt-5 pb-7 text-sm opacity-75">
        © {new Date().getFullYear()} Second Home, Lahore. {t('footer.rights')}
      </div>
    </footer>
  );
}

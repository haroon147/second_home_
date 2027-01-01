import { Link } from 'react-router-dom';
import { useLang } from '../i18n';
import { waLink } from '../data/clinic';
import { ArrowIcon, CheckIcon, WhatsAppIcon } from './Icons';

const star = 'M12 2l2.6 6.9L22 9.3l-5.8 4.6L18.2 21 12 17l-6.2 4 2-7.1L2 9.3l7.4-.4z';

/** Floating background shapes used behind heroes. */
function Blobs({ onTint = false }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <span className={`absolute -top-28 -start-20 size-[340px] animate-float rounded-full opacity-70 ${onTint ? 'bg-white/55' : 'bg-sun-soft'}`} />
      <span className={`absolute -bottom-28 end-[8%] size-[260px] animate-float rounded-full opacity-70 [animation-delay:-5s] ${onTint ? 'bg-white/40' : 'bg-(--tint,var(--color-teal-soft))'}`} />
      <span className="absolute top-[30%] -end-8 size-[120px] animate-float rounded-full bg-coral-soft opacity-70 [animation-delay:-9s]" />
      {/* kept clear of the text: bottom, on the empty right-hand side */}
      <svg className="absolute bottom-5 end-[30%] w-[110px] fill-none stroke-coral stroke-4 opacity-60 [stroke-linecap:round] max-md:hidden" viewBox="0 0 120 30">
        <path d="M2 15c10-12 20-12 30 0s20 12 30 0 20-12 30 0 20 12 26 4" />
      </svg>
      <svg className="absolute top-[22%] start-[46%] w-[22px] animate-twinkle fill-sun" viewBox="0 0 24 24"><path d={star} /></svg>
      <svg className="absolute top-[70%] end-[30%] w-4 animate-twinkle fill-lavender [animation-delay:-1.7s]" viewBox="0 0 24 24"><path d={star} /></svg>
    </div>
  );
}

/** Soft coloured page header. */
export function PageHero({ kicker, title, lead, children, color = 'teal' }) {
  return (
    <section className={`tint-${color} relative overflow-hidden bg-(--tint) pt-16 pb-[72px]`}>
      <Blobs onTint />
      <div className="wrap relative z-10 animate-rise">
        {kicker && <span className="kicker">{kicker}</span>}
        <h1 className="h1 mb-4 max-w-[20ch]">{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function ServiceCard({ service }) {
  const { L, t } = useLang();
  return (
    <Link
      to={`/services/${service.slug}`}
      className={`tint-${service.color} group relative isolate flex flex-col gap-1.5 overflow-hidden rounded-[32px] border-2 border-transparent bg-white p-7 text-ink no-underline
        transition duration-300 ease-bounce hover:-translate-y-1.5 hover:-rotate-[0.4deg] hover:border-(--accent) hover:shadow-lift`}
    >
      <span className="absolute -top-[70px] -end-[60px] -z-10 size-[180px] rounded-full bg-(--tint) transition-transform duration-500 ease-bounce group-hover:scale-[2.6]" />
      <span className="mb-2.5 grid size-[62px] place-items-center rounded-[20px] bg-(--tint) text-3xl transition duration-500 ease-bounce group-hover:-rotate-10 group-hover:scale-110 group-hover:bg-white" aria-hidden="true">
        {service.icon}
      </span>
      <h3 className="h3 m-0">{L(service.name)}</h3>
      <p className="m-0 flex-1 text-muted">{L(service.short)}</p>
      <span className="mt-2 text-[0.82rem] font-bold opacity-75">{L(service.who)}</span>
      <span className="link-arrow mt-2.5">
        {t('common.learnMore')} <ArrowIcon />
      </span>
    </Link>
  );
}

const avatarSizes = {
  sm: 'size-12 text-[0.95rem]',
  md: 'size-[72px] text-xl',
  lg: 'size-24 text-[1.7rem]',
  xl: 'w-full aspect-square text-[clamp(3rem,8vw,5rem)] border-8 border-white shadow-lift',
};

export function Avatar({ member, size = 'md' }) {
  const { L } = useLang();
  const cls = `shrink-0 rounded-[42%_58%_55%_45%/50%_45%_55%_50%] ${avatarSizes[size]}`;
  return member.photo ? (
    <img className={`${cls} object-cover`} src={member.photo} alt={L(member.name)} />
  ) : (
    <span className={`tint-${member.color} ${cls} grid place-items-center bg-(--tint) font-brand font-semibold`} aria-hidden="true">
      {member.initials}
    </span>
  );
}

export function WhatsAppFloat() {
  const { t } = useLang();
  return (
    <a
      className="group fixed end-4 bottom-4 z-[60] grid size-[54px] place-items-center rounded-full bg-wa text-white shadow-[0_12px_28px_-8px_rgb(18_140_74/0.7)]
        transition-transform duration-300 ease-bounce hover:scale-110 hover:-rotate-6 sm:end-[22px] sm:bottom-[22px] sm:size-[60px]"
      href={waLink()}
      target="_blank"
      rel="noreferrer"
      aria-label={t('common.whatsapp')}
    >
      <span className="absolute inset-0 -z-10 animate-ping-soft rounded-full bg-wa" />
      <WhatsAppIcon width="28" height="28" />
      <span className="pointer-events-none absolute end-[72px] hidden translate-x-2 whitespace-nowrap rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-ink opacity-0 shadow-soft transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 sm:block rtl:-translate-x-2">
        {t('common.whatsapp')}
      </span>
    </a>
  );
}

export function SectionHead({ kicker, title, lead, center }) {
  return (
    <div className={center ? 'mb-11 text-center [&_.lead]:mx-auto' : 'mb-11'}>
      {kicker && <span className="kicker">{kicker}</span>}
      <h2 className="h2 mb-3">{title}</h2>
      {lead && <p className="lead">{lead}</p>}
    </div>
  );
}

/** Bulleted list with friendly round check marks. */
export function CheckList({ items, className = '' }) {
  return (
    <ul className={`m-0 grid list-none gap-3 p-0 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <span className="mt-0.5 grid size-[26px] shrink-0 place-items-center rounded-full bg-teal-soft text-teal-deep ur:mt-2">
            <CheckIcon width="16" height="16" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Coloured side panel used on detail pages and forms. */
export function SideCard({ title, tint, className = '', children }) {
  return (
    <div className={`${tint ? `tint-${tint} bg-(--tint)` : 'bg-white shadow-soft'} rounded-[22px] p-6 ${className}`}>
      {title && <h3 className="mb-3 text-base tracking-[0.08em] text-muted uppercase ur:tracking-normal ur:normal-case">{title}</h3>}
      {children}
    </div>
  );
}

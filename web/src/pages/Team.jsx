import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { team } from '../data/team';
import { getService } from '../data/services';
import { Avatar, PageHero } from '../components/Bits';
import { ArrowIcon } from '../components/Icons';
import { useLive } from '../lib/live';

const dt = 'mt-2.5 text-xs font-extrabold uppercase tracking-[0.08em] text-coral-deep ur:text-sm ur:normal-case ur:tracking-normal';

export function ServiceLinks({ slugs, vertical = false }) {
  const { L } = useLang();
  return (
    <ul className={`m-0 flex list-none gap-2 p-0 ${vertical ? 'flex-col' : 'flex-wrap'}`}>
      {slugs.map((slug) => {
        const s = getService(slug);
        return (
          <li key={slug}>
            <Link to={`/services/${slug}`} className="inline-flex items-center gap-1.5 rounded-xl bg-cream px-3 py-1.5 text-[0.9rem] font-bold text-ink no-underline transition-colors hover:bg-sun-soft">
              <span aria-hidden="true">{s.icon}</span> {L(s.name)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const tints = ['teal', 'coral', 'lavender', 'green', 'sky', 'yellow'];
const initials = (name) =>
  name
    .replace(/^(dr|mr|mrs|ms|miss)\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

const dayOrder = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const time12 = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
};
/** "Mon–Fri 9 AM–5 PM · Sat 10 AM–1 PM" from a doctor's weekly schedule (days in a row with the same hours are joined). */
function hoursText(schedule, lang) {
  const names = lang === 'ur'
    ? { mon: 'پیر', tue: 'منگل', wed: 'بدھ', thu: 'جمعرات', fri: 'جمعہ', sat: 'ہفتہ', sun: 'اتوار' }
    : { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
  const groups = [];
  for (const d of dayOrder) {
    const s = schedule?.[d];
    if (!s?.start || !s?.end) continue;
    const span = `${time12(s.start)}–${time12(s.end)}`;
    const last = groups[groups.length - 1];
    if (last && last.span === span && dayOrder.indexOf(last.to) === dayOrder.indexOf(d) - 1) last.to = d;
    else groups.push({ from: d, to: d, span });
  }
  return groups.map((g) => `${names[g.from]}${g.to !== g.from ? '–' + names[g.to] : ''} ${g.span}`).join(' · ');
}

/** Doctors added by the admin in the staff app: everything on these cards comes from their profile. */
function LiveTeam({ doctors }) {
  const { t, lang } = useLang();
  return (
    <div className="wrap grid gap-7 md:grid-cols-2">
      {doctors.map((d, i) => {
        const name = (lang === 'ur' && d.nameUr) || d.name;
        const title = (lang === 'ur' && d.titleUr) || d.title;
        const quals = Array.isArray(d.qualifications) ? d.qualifications.filter(Boolean) : [];
        const hours = hoursText(d.schedule, lang);
        const services = (d.services || []).filter((s) => getService(s));
        return (
          <article key={d.id} className="card flex flex-col gap-2.5 p-6 transition-transform duration-300 ease-bounce hover:-translate-y-1 sm:p-8">
            <div className="flex items-center gap-4 sm:gap-5">
              <Avatar member={{ initials: initials(d.name), color: tints[i % tints.length], name: d.name, photo: d.photo }} size="lg" />
              <div className="min-w-0">
                <h2 className="m-0 text-[1.4rem] sm:text-[1.6rem]">{name}</h2>
                {title && <p className="m-0 font-bold text-muted">{title}</p>}
              </div>
            </div>
            <dl className="mt-2.5 mb-4 grid gap-1">
              {quals.length > 0 && (
                <>
                  <dt className={dt}>{t('team.qualifications')}</dt>
                  <dd className="m-0">
                    <ul className="mt-1 flex list-none flex-wrap gap-2 p-0">
                      {quals.map((q) => (
                        <li key={q} className="chip">{q}</li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}
              {d.bio && (
                <>
                  <dt className={dt}>{t('team.experience')}</dt>
                  <dd className="m-0 whitespace-pre-line">{d.bio}</dd>
                </>
              )}
              {hours && (
                <>
                  <dt className={dt}>{t('team.hours')}</dt>
                  <dd className="m-0 font-semibold" dir="auto">🕘 {hours}</dd>
                </>
              )}
              {services.length > 0 && (
                <>
                  <dt className={dt}>{t('team.services')}</dt>
                  <dd className="m-0">
                    <ServiceLinks slugs={services} />
                  </dd>
                </>
              )}
            </dl>
            {services[0] && (
              <Link to={`/book?service=${services[0]}&doctor=${d.id}`} className="btn btn-primary btn-sm mt-auto self-start">
                {t('common.bookNow')} <ArrowIcon />
              </Link>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default function Team() {
  const { t, L } = useLang();
  usePageTitle(t('nav.team'));
  const { doctors } = useLive();
  const active = doctors.filter((d) => d.active === true);
  if (active.length) {
    return (
      <>
        <PageHero color="lavender" kicker={t('nav.team')} title={t('team.title')} lead={t('team.lead')} />
        <section className="py-20">
          <LiveTeam doctors={active} />
        </section>
      </>
    );
  }
  return (
    <>
      <PageHero color="lavender" kicker={t('nav.team')} title={t('team.title')} lead={t('team.lead')} />
      <section className="py-20">
        <div className="wrap grid gap-7 md:grid-cols-2">
          {team.map((m) => (
            <article
              key={m.id}
              className="card flex flex-col gap-2.5 p-6 transition-transform duration-300 ease-bounce hover:-translate-y-1 sm:p-8"
            >
              <div className="flex items-center gap-5">
                <Avatar member={m} size="lg" />
                <div>
                  <h2 className="m-0 text-[1.6rem]">{L(m.name)}</h2>
                  <p className="m-0 font-bold text-muted">{L(m.role)}</p>
                </div>
              </div>
              <dl className="mt-2.5 mb-4 grid gap-1">
                <dt className={dt}>{t('team.qualifications')}</dt>
                <dd className="m-0">
                  <ul className="mt-1 flex list-none flex-wrap gap-2 p-0">
                    {L(m.qualifications).map((q) => (
                      <li key={q} className="chip">{q}</li>
                    ))}
                  </ul>
                </dd>
                <dt className={dt}>{t('team.experience')}</dt>
                <dd className="m-0">{L(m.experience)}</dd>
                <dt className={dt}>{t('team.services')}</dt>
                <dd className="m-0">
                  <ServiceLinks slugs={m.services.filter((x) => getService(x))} />
                </dd>
              </dl>
              <Link to={`/book?service=${m.services[0]}&clinician=${m.id}`} className="btn btn-primary btn-sm mt-auto self-start">
                {t('common.bookNow')} <ArrowIcon />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

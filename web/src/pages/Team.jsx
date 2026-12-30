import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { team } from '../data/team';
import { getService } from '../data/services';
import { Avatar, PageHero } from '../components/Bits';
import { ArrowIcon } from '../components/Icons';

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

export default function Team() {
  const { t, L } = useLang();
  usePageTitle(t('nav.team'));
  return (
    <>
      <PageHero color="lavender" kicker={t('nav.team')} title={t('team.title')} lead={t('team.lead')} />
      <section className="py-20">
        <div className="wrap grid gap-7 md:grid-cols-2">
          {team.map((m, i) => (
            <article
              key={m.id}
              className={`card flex flex-col gap-2.5 p-6 transition-transform duration-300 ease-bounce hover:-translate-y-1 sm:p-8 ${
                i === 0 ? 'bg-linear-135 from-white from-60% to-teal-soft md:col-span-2' : ''
              }`}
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
                  <ServiceLinks slugs={m.services} />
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

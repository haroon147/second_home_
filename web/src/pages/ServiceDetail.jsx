import { Link, useParams } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { getService, services } from '../data/services';
import { getMember } from '../data/team';
import { waLink } from '../data/clinic';
import { Avatar, CheckList, PageHero, SideCard } from '../components/Bits';
import { ArrowIcon, WhatsAppIcon } from '../components/Icons';
import NotFound from './NotFound';

export default function ServiceDetail() {
  const { slug } = useParams();
  const { t, L } = useLang();
  const service = getService(slug);
  usePageTitle(service ? L(service.name) : null);
  if (!service) return <NotFound />;

  const others = services.filter((s) => s.slug !== slug).slice(0, 3);
  const bookHref = `/book?service=${service.slug}`;

  return (
    <>
      <PageHero color={service.color} kicker={<Link to="/services">← {t('common.allServices')}</Link>} title={L(service.name)} lead={L(service.short)}>
        <div
          aria-hidden="true"
          className="mt-2.5 grid size-[1.6em] -rotate-6 place-items-center rounded-[34%] bg-white text-[54px] shadow-lift md:absolute md:end-0 md:top-1/2 md:mt-0 md:-translate-y-1/2 md:animate-bob md:text-[clamp(70px,12vw,150px)]"
        >
          {service.icon}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3.5">
          <Link to={bookHref} className="btn btn-primary btn-lg">
            {t('common.bookNow')} <ArrowIcon />
          </Link>
          {service.online && <span className="pill">💻 {t('common.availableOnline')}</span>}
        </div>
      </PageHero>

      <section className="py-20">
        <div className="wrap grid items-start gap-12 lg:grid-cols-[1fr_360px]">
          <div>
            <p className="mb-10 text-xl leading-relaxed ur:text-lg ur:leading-[2.2]">{L(service.intro)}</p>

            <h2 className="mt-9 mb-4 text-[1.6rem]">{t('common.whatWeOffer')}</h2>
            <CheckList items={L(service.offer)} />

            <h2 className="mt-9 mb-4 text-[1.6rem]">{t('common.session')}</h2>
            <ol className="relative m-0 list-none p-0 before:absolute before:start-[21px] before:top-2.5 before:bottom-2.5 before:border-s-[3px] before:border-dashed before:border-line">
              {L(service.session).map((s, i) => (
                <li key={i} className="relative flex items-start gap-[18px] pt-2 pb-4">
                  <span className="relative z-10 grid size-[45px] shrink-0 place-items-center rounded-full border-4 border-cream bg-sun font-brand font-bold">{i + 1}</span>
                  <p className="m-0 flex-1 rounded-[18px] bg-white px-5 py-3.5 shadow-soft">{s}</p>
                </li>
              ))}
            </ol>
          </div>

          <aside className="grid gap-5 lg:sticky lg:top-[100px]">
            <SideCard tint={service.color} title={t('common.whoFor')}>
              <p className="m-0 font-head text-[1.3rem] leading-snug font-semibold ur:text-lg ur:leading-loose">{L(service.who)}</p>
            </SideCard>

            <SideCard title={t('common.providedBy')}>
              <ul className="m-0 grid list-none gap-3.5 p-0">
                {service.team.map((id) => {
                  const m = getMember(id);
                  return (
                    <li key={id} className="flex items-center gap-3">
                      <Avatar member={m} size="sm" />
                      <div className="flex flex-col leading-snug ur:leading-loose">
                        <strong>{L(m.name)}</strong>
                        <span className="text-sm text-muted">{L(m.role)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </SideCard>

            <SideCard className="grid gap-2.5">
              <h3 className="m-0 text-xl">{t('services.readyTitle')}</h3>
              <p className="mb-1.5 text-muted">{t('services.readyText')}</p>
              <Link to={bookHref} className="btn btn-primary btn-block">
                {t('common.bookNow')} <ArrowIcon />
              </Link>
              <a className="btn btn-whatsapp btn-block" href={waLink(`Hello Second Home, I have a question about ${service.name.en}.`)} target="_blank" rel="noreferrer">
                <WhatsAppIcon /> {t('common.whatsapp')}
              </a>
            </SideCard>
          </aside>
        </div>
      </section>

      <section className="border-y-2 border-dashed border-line bg-paper py-20">
        <div className="wrap">
          <h2 className="mb-6 text-[clamp(1.4rem,2.4vw,1.9rem)]">{t('services.other')}</h2>
          <div className="flex flex-wrap gap-3">
            {[...others.map((s) => ({ ...s, to: `/services/${s.slug}` })), { slug: 'all', to: '/services' }].map((s) => (
              <Link
                key={s.slug}
                to={s.to}
                className={`${s.color ? `tint-${s.color} bg-(--tint)` : 'bg-white'} inline-flex items-center gap-2 rounded-full border-2 border-transparent px-5 py-3 font-bold text-ink no-underline transition hover:-translate-y-0.5 hover:border-(--accent,var(--color-ink))`}
              >
                {s.icon ? (
                  <>
                    <span aria-hidden="true">{s.icon}</span> {L(s.name)}
                  </>
                ) : (
                  <>
                    {t('common.allServices')} <ArrowIcon />
                  </>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

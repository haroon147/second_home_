import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { services } from '../data/services';
import { CheckList, PageHero, SideCard } from '../components/Bits';
import { Steps } from './Home';
import { ArrowIcon } from '../components/Icons';

export default function Online() {
  const { t, L } = useLang();
  usePageTitle(t('online.title'));
  const onlineServices = services.filter((s) => s.online && s.slug !== 'online-video-consultation');
  const sub = 'mb-6 text-[clamp(1.4rem,2.4vw,1.9rem)]';

  return (
    <>
      <PageHero color="lavender" kicker={t('nav.online')} title={t('online.title')} lead={t('online.lead')}>
        <div className="mt-6">
          <Link to="/book?service=online-video-consultation&mode=online" className="btn btn-primary btn-lg">
            {t('online.cta')} <ArrowIcon />
          </Link>
        </div>
      </PageHero>

      <section className="py-20">
        <div className="wrap">
          <h2 className={`${sub} text-center`}>{t('online.howTitle')}</h2>
          <Steps prefix="online.s" count={4} />
        </div>
      </section>

      <section className="border-y-2 border-dashed border-line bg-paper py-20">
        <div className="wrap grid gap-6 md:grid-cols-2">
          <SideCard>
            <h2 className={sub}>{t('online.needTitle')}</h2>
            <CheckList items={[1, 2, 3, 4, 5].map((n) => t(`online.n${n}`))} />
          </SideCard>
          <SideCard>
            <h2 className={sub}>{t('online.servicesTitle')}</h2>
            <ul className="m-0 grid list-none gap-2 p-0">
              {onlineServices.map((s) => (
                <li key={s.slug}>
                  <Link to={`/book?service=${s.slug}&mode=online`} className="flex w-full items-center gap-2 rounded-xl bg-cream px-4 py-3 font-bold text-ink no-underline transition-colors hover:bg-sun-soft">
                    <span aria-hidden="true">{s.icon}</span> {L(s.name)} <ArrowIcon className="ms-auto" />
                  </Link>
                </li>
              ))}
            </ul>
          </SideCard>
        </div>
      </section>
    </>
  );
}

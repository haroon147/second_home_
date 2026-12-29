import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { services } from '../data/services';
import { team } from '../data/team';
import { articles } from '../data/resources';
import { clinic, waLink } from '../data/clinic';
import HeroArt from '../components/HeroArt';
import { Avatar, Blobs, SectionHead, ServiceCard } from '../components/Bits';
import { ArticleCard } from './Resources';
import { ArrowIcon, CheckIcon, LockIcon, PhoneIcon, WhatsAppIcon } from '../components/Icons';

const stepColors = ['bg-coral', 'bg-teal', 'bg-lavender', 'bg-leaf-deep'];

export function Steps({ prefix, count }) {
  const { t } = useLang();
  return (
    <ol className={`m-0 mt-10 grid list-none gap-7 p-0 max-sm:gap-y-[52px] sm:grid-cols-2 sm:gap-y-[52px] ${count === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} lg:gap-y-7`}>
      {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
        <li key={n} className="card relative px-6 pt-8 pb-6 text-center">
          <span className={`${stepColors[n - 1]} mx-auto -mt-[62px] mb-3.5 grid size-[58px] place-items-center rounded-full border-[5px] border-paper font-brand text-2xl font-bold text-white`}>
            {n}
          </span>
          <h3 className="h3">{t(`${prefix}${n}t`)}</h3>
          <p className="m-0 text-muted">{t(`${prefix}${n}d`)}</p>
        </li>
      ))}
    </ol>
  );
}

function FeatureCard({ tint, icon, title, text, to, cta }) {
  return (
    <div className={`tint-${tint} relative overflow-hidden rounded-[32px] bg-(--tint) p-8 sm:p-10`}>
      <span className="pointer-events-none absolute -end-20 -bottom-24 size-[220px] rounded-full border-[30px] border-white/45" />
      <span className="mb-4 grid size-[54px] place-items-center rounded-[18px] bg-white text-[26px] text-coral-deep shadow-soft">{icon}</span>
      <h3 className="h3">{title}</h3>
      <p className="max-w-[44ch]">{text}</p>
      <Link to={to} className="btn btn-dark relative">
        {cta} <ArrowIcon />
      </Link>
    </div>
  );
}

export default function Home() {
  const { t, L } = useLang();
  usePageTitle(null);
  const lead = team[0];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden pt-6 pb-20 md:pt-12">
        <Blobs />
        <div className="wrap relative z-10 grid items-center gap-12 md:grid-cols-[1.05fr_1fr]">
          <div className="animate-rise max-md:order-2">
            <span className="kicker">{t('home.eyebrow')}</span>
            <h1 className="h1 mb-5">
              {t('home.title1')} <span className="marker">{t('home.title2')}</span>
            </h1>
            <p className="lead mb-5">{t('home.lead')}</p>
            <p className="mb-8 flex flex-wrap gap-x-3 gap-y-1 font-head text-xl font-semibold">
              {['learn', 'play', 'grow', 'belong'].map((w, i) => (
                <span key={w} className={['text-teal', 'text-leaf-deep', 'text-lavender', 'text-coral'][i]}>
                  {t(`home.${w}`)}
                  {i < 3 && <span className="ms-3 text-line">•</span>}
                </span>
              ))}
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Link to="/book" className="btn btn-primary btn-lg">
                {t('nav.book')} <ArrowIcon />
              </Link>
              <Link to="/services" className="btn btn-ghost btn-lg">
                {t('home.ctaServices')}
              </Link>
            </div>
            <ul className="mt-9 grid list-none gap-x-5 gap-y-2.5 p-0 sm:grid-cols-2">
              {['trust1', 'trust2', 'trust3', 'trust4'].map((k) => (
                <li key={k} className="flex items-center gap-2.5 text-[0.95rem] font-bold">
                  <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-leaf-soft text-leaf-deep">
                    <CheckIcon width="16" height="16" />
                  </span>
                  {t(`home.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <HeroArt bubble={t('home.bubble')} />
        </div>
      </section>

      {/* SERVICES */}
      <section className="py-20">
        <div className="wrap">
          <SectionHead kicker={t('home.servicesKicker')} title={t('home.servicesTitle')} lead={t('home.servicesLead')} center />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-6">
            {services.map((s) => (
              <ServiceCard key={s.slug} service={s} />
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y-2 border-dashed border-line bg-paper py-20">
        <div className="wrap">
          <SectionHead kicker={t('home.stepsKicker')} title={t('home.stepsTitle')} center />
          <Steps prefix="home.step" count={3} />
        </div>
      </section>

      {/* LEAD CLINICIAN */}
      <section className="py-20">
        <div className="wrap">
          <div className="grid items-center gap-7 rounded-[40px] bg-white p-7 shadow-soft md:grid-cols-[320px_1fr] md:gap-14 md:p-12">
            <div className="relative max-w-60 md:max-w-none">
              <Avatar member={lead} size="xl" />
              <span className="absolute -end-2.5 bottom-2.5 -rotate-6 rounded-full bg-sun px-4 py-2 font-extrabold shadow-soft">PACP #197</span>
            </div>
            <div>
              <span className="kicker bg-teal-soft">{t('home.teamKicker')}</span>
              <h2 className="h2 mb-1">{L(lead.name)}</h2>
              <p className="font-bold text-muted">{L(lead.role)}</p>
              <ul className="my-3.5 flex list-none flex-wrap gap-2 p-0">
                {L(lead.qualifications).map((q) => (
                  <li key={q} className="chip">{q}</li>
                ))}
              </ul>
              <blockquote className="my-5 border-s-[5px] border-sun ps-5 text-lg italic ur:not-italic">“{t('home.teamQuote')}”</blockquote>
              <Link to="/team" className="link-arrow">
                {t('home.teamCta')} <ArrowIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CONCESSION + ONLINE */}
      <section className="py-9">
        <div className="wrap grid gap-6 md:grid-cols-2">
          <FeatureCard tint="coral" icon={<LockIcon />} title={t('home.concessionTitle')} text={t('home.concessionText')} to="/concession" cta={t('home.concessionCta')} />
          <FeatureCard tint="lavender" icon="💻" title={t('home.onlineTitle')} text={t('home.onlineText')} to="/online" cta={t('home.onlineCta')} />
        </div>
      </section>

      {/* RESOURCES */}
      <section className="py-20">
        <div className="wrap">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5 [&>div]:mb-0">
            <SectionHead kicker={t('home.resourcesKicker')} title={t('home.resourcesTitle')} />
            <Link to="/resources" className="link-arrow">
              {t('home.resourcesCta')} <ArrowIcon />
            </Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6">
            {articles.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section className="py-9">
        <div className="wrap">
          <div className="relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[40px] bg-teal bg-[radial-gradient(circle_at_92%_20%,rgb(255_200_87/0.35)_0_70px,transparent_71px),radial-gradient(circle_at_5%_110%,rgb(242_121_91/0.4)_0_90px,transparent_91px)] px-6 py-8 text-white sm:p-12">
            <div>
              <h2 className="h2 mb-2 max-w-[22ch]">{t('home.contactTitle')}</h2>
              <p className="m-0 opacity-90">{t('home.contactText')}</p>
            </div>
            <div className="flex flex-wrap gap-3.5">
              <a className="btn btn-whatsapp btn-lg" href={waLink()} target="_blank" rel="noreferrer">
                <WhatsAppIcon /> {t('common.whatsapp')}
              </a>
              <a className="btn btn-light btn-lg" href={clinic.phoneHref}>
                <PhoneIcon /> <span dir="ltr">{clinic.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

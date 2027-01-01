import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useLang, usePageTitle } from '../i18n';
import { services } from '../data/services';
import { useLive } from '../lib/live';
import { articles } from '../data/resources';
import { clinic, waLink } from '../data/clinic';
import KidsScene from '../components/KidsScene';
import { SectionHead, ServiceCard } from '../components/Bits';
import { ArticleCard } from './Resources';
import { ArrowIcon, CheckIcon, LockIcon, PhoneIcon, WhatsAppIcon } from '../components/Icons';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const stepColors = ['bg-coral', 'bg-teal', 'bg-lavender', 'bg-leaf-deep'];

export function Steps({ prefix, count }) {
  const { t } = useLang();
  return (
    <ol className={`m-0 mt-10 grid list-none gap-7 p-0 max-sm:gap-y-[52px] sm:grid-cols-2 sm:gap-y-[52px] ${count === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} lg:gap-y-7`}>
      {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
        <li key={n} className="gs-step card relative px-6 pt-8 pb-6 text-center transition-[translate,box-shadow] duration-300 ease-bounce hover:-translate-y-1 hover:shadow-lift">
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
    <div className={`gs-reveal tint-${tint} group relative overflow-hidden rounded-[32px] bg-(--tint) p-8 transition-[translate,box-shadow] duration-500 ease-bounce hover:-translate-y-1 hover:shadow-lift sm:p-10`}>
      <span className="pointer-events-none absolute -end-20 -bottom-24 size-[220px] rounded-full border-[30px] border-white/45 transition duration-700 ease-bounce group-hover:scale-110" />
      <span className="mb-4 grid size-[54px] place-items-center rounded-[18px] bg-white text-[26px] text-coral-deep shadow-soft">{icon}</span>
      <h3 className="h3">{title}</h3>
      <p className="max-w-[44ch]">{text}</p>
      <Link to={to} className="btn btn-dark relative">
        {cta} <ArrowIcon />
      </Link>
    </div>
  );
}

/** Splits a heading into words so each can be animated (keeps Urdu letters joined inside a word). */
/** Each word animates in on its own. The last two words stay together, so no word is left alone on a line. */
function Words({ text, className = '' }) {
  const words = text.split(' ');
  const groups = words.length > 2 ? [...words.slice(0, -2).map((w) => [w]), words.slice(-2)] : words.map((w) => [w]);
  return groups.map((g, i) => (
    <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
      {g.map((w, j) => (
        <span key={j}>
          {j > 0 && ' '}
          <span className={`gs-word inline-block ${className}`}>{w}</span>
        </span>
      ))}
      {' '}
    </span>
  ));
}

/** All the page motion. Everything is visible without it; with "reduce motion" switched on, nothing moves. */
function useHomeMotion(root, lang, contentKey) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(root);

        // --- hero entrance ---
        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
        intro
          .from(q('.gs-kicker'), { y: 16, autoAlpha: 0, duration: 0.6 })
          .from(q('.gs-word'), { yPercent: 110, rotate: 4, duration: 0.8, stagger: 0.06 }, '-=0.3')
          .from(q('.gs-fade'), { y: 22, autoAlpha: 0, duration: 0.7, stagger: 0.1 }, '-=0.5')
          .from(q('.gs-trust li'), { x: -14, autoAlpha: 0, duration: 0.5, stagger: 0.07 }, '-=0.4');

        // --- illustration entrance ---
        const art = gsap.timeline({ delay: 0.2, defaults: { ease: 'back.out(1.7)' } });
        art
          .from(q('.ks-blob'), { scale: 0.85, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1, ease: 'power3.out' })
          .from(q('.ks-rug'), { scaleX: 0, transformOrigin: '50% 50%', duration: 0.6 }, '-=0.5')
          .from(q('.ks-kid1, .ks-kid2'), { y: 40, autoAlpha: 0, duration: 0.7, stagger: 0.15 }, '-=0.3')
          .from(q('.ks-block'), { y: -260, autoAlpha: 0, duration: 0.7, stagger: 0.22, ease: 'bounce.out' }, '-=0.2')
          .from(q('.ks-balloon'), { scale: 0.2, autoAlpha: 0, transformOrigin: '50% 100%', duration: 1.1, ease: 'elastic.out(1,0.5)' }, '-=0.6')
                    .from(q('.ks-piece'), { scale: 0, rotate: -120, transformOrigin: '50% 50%', duration: 0.8, stagger: 0.1 }, '-=0.8')
          .from(q('.ks-bubble'), { scale: 0.5, autoAlpha: 0, transformOrigin: '0% 100%', duration: 0.6 }, '-=0.4');

        // infinity sign draws itself, then the colours keep flowing slowly
        const inf = q('.ks-infinity')[0];
        if (inf) {
          const len = inf.getTotalLength();
          gsap.set(inf, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(inf, { strokeDashoffset: 0, duration: 2.2, delay: 0.6, ease: 'power2.inOut' });
          gsap.to(inf, { scale: 1.05, transformOrigin: '50% 50%', duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2.8 });
        }

        // --- gentle, calm loops (slow on purpose) ---
        const loop = (t, v) => gsap.to(q(t), { yoyo: true, repeat: -1, ease: 'sine.inOut', ...v });
        loop('.ks-balloon', { rotate: 5, transformOrigin: '50% 100%', duration: 2.6, delay: 1.6 }); // sways from the child's hand
        loop('.ks-cloud', { x: 26, duration: 7 });
        loop('.ks-cloud2', { x: -20, duration: 9 });
        loop('.ks-sun', { scale: 1.06, transformOrigin: '50% 50%', duration: 3 });
        loop('.ks-head1', { rotate: 3, transformOrigin: '50% 90%', duration: 1.8 });
        loop('.ks-head2', { rotate: -3, transformOrigin: '50% 90%', duration: 2.2, delay: 0.5 });
        loop('.ks-arm1', { rotate: -8, transformOrigin: '0% 50%', duration: 1.4 });
        gsap.to(q('.ks-wave'), { rotate: 16, transformOrigin: '100% 100%', duration: 0.35, yoyo: true, repeat: 5, repeatDelay: 0.05, ease: 'sine.inOut', delay: 2.4 });
        gsap.to(q('.ks-wave'), { rotate: 14, transformOrigin: '100% 100%', duration: 0.35, yoyo: true, repeat: 5, ease: 'sine.inOut', delay: 8, repeatDelay: 0.05 });
        q('.ks-piece').forEach((p, i) =>
          gsap.to(p, { y: gsap.utils.random(-14, 14), rotate: gsap.utils.random(-20, 20), transformOrigin: '50% 50%', duration: gsap.utils.random(3, 5), yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.5 + i * 0.3 }),
        );
        gsap.to(q('.ks-spark'), { scale: 0.4, autoAlpha: 0.4, transformOrigin: '50% 50%', duration: 1.4, stagger: { each: 0.5, repeat: -1, yoyo: true }, ease: 'sine.inOut' });
        gsap.to(q('.ks-eyes1, .ks-eyes2'), { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.09, yoyo: true, repeat: -1, repeatDelay: 3.4, stagger: 0.9, delay: 2 });
        // the top block wobbles now and then
        gsap.to(q('.ks-block')[2] ?? [], { rotate: 6, transformOrigin: '50% 100%', duration: 0.25, yoyo: true, repeat: 3, repeatDelay: 0.05, ease: 'sine.inOut', delay: 4, repeatRefresh: false });

        // pointer parallax (desktop only)
        const scene = q('.ks-scene')[0];
        const layers = q('[data-depth]').map((el) => ({
          x: gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3' }),
          y: gsap.quickTo(el, 'y', { duration: 0.8, ease: 'power3' }),
          d: Number(el.dataset.depth),
        }));
        const onMove = (e) => {
          if (!scene) return;
          const r = scene.getBoundingClientRect();
          const dx = (e.clientX - r.left) / r.width - 0.5;
          const dy = (e.clientY - r.top) / r.height - 0.5;
          layers.forEach((l) => {
            l.x(dx * 14 * l.d);
            l.y(dy * 10 * l.d);
          });
        };
        const fine = window.matchMedia('(pointer: fine)').matches;
        if (fine) window.addEventListener('pointermove', onMove);

        // hero drifts up slowly as you scroll away
        gsap.to(q('.ks-scene'), { yPercent: -8, ease: 'none', scrollTrigger: { trigger: q('.gs-hero')[0], start: 'top top', end: 'bottom top', scrub: true } });

        // --- therapy strip: endless slow scroll ---
        const track = q('.gs-marquee')[0];
        if (track) gsap.to(track, { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });

        // --- stats count up ---
        q('.gs-count').forEach((el) => {
          const end = Number(el.dataset.to);
          const n = { v: 0 };
          gsap.to(n, {
            v: end,
            duration: 1.6,
            ease: 'power2.out',
            snap: { v: 1 },
            onUpdate: () => (el.textContent = n.v),
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          });
        });

        // --- sections reveal as they come into view ---
        gsap.set(q('.gs-reveal, .gs-card, .gs-step'), { autoAlpha: 0, y: 40 });
        ScrollTrigger.batch(q('.gs-reveal, .gs-card, .gs-step'), {
          start: 'top 88%',
          once: true,
          onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', overwrite: true }),
        });
        // the dotted line under the steps fills as you scroll
        gsap.from(q('.gs-line'), { scaleX: 0, transformOrigin: document.dir === 'rtl' ? 'right center' : 'left center', ease: 'none', scrollTrigger: { trigger: q('.gs-steps')[0], start: 'top 80%', end: 'bottom 60%', scrub: true } });
        // floating shapes in the calm section
        gsap.to(q('.gs-float'), { y: -18, rotate: 12, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut', stagger: 0.6 });

        return () => window.removeEventListener('pointermove', onMove);
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  );
  // Live content (services, articles) can change the page height after load: re-measure scroll positions.
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [contentKey]);
}

export default function Home() {
  const { t, L, lang } = useLang();
  usePageTitle(null);
  const root = useRef(null);
  useHomeMotion(root, lang, `${services.length}-${articles.length}`);

  const { doctors } = useLive();
  const doctorCount = doctors.filter((d) => d.active === true).length;
  const stats = [
    { n: services.length, label: t('home.statTherapies'), color: 'text-coral' },
    { n: doctorCount, label: t('home.statTeam'), color: 'text-teal' },
    { n: 2, label: t('home.statLang'), color: 'text-lavender' },
  ].filter((s) => s.n > 0);

  return (
    <div ref={root} className="overflow-x-clip">
      {/* HERO */}
      <section className="gs-hero relative overflow-hidden pt-8 pb-16 md:pt-14 md:pb-24">
        <div className="pointer-events-none absolute inset-0 -z-0" aria-hidden="true">
          <div className="absolute -top-40 -start-40 size-[520px] rounded-full bg-sun-soft opacity-80 blur-3xl" />
          <div className="absolute top-20 end-[-10%] size-[480px] rounded-full bg-teal-soft opacity-90 blur-3xl" />
          <div className="absolute bottom-[-30%] start-[30%] size-[420px] rounded-full bg-lavender-soft opacity-70 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(31_45_92/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        </div>
        <div className="wrap relative z-10 grid items-center gap-10 md:grid-cols-[1.05fr_1fr] md:gap-12">
          <div className="max-md:order-2">
            <span className="gs-kicker kicker inline-flex items-center gap-2 border border-white bg-white/80 shadow-soft backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping-soft rounded-full bg-leaf" />
                <span className="relative inline-flex size-2 rounded-full bg-leaf-deep" />
              </span>
              {t('home.eyebrow')}
            </span>
            <h1 className="h1 mb-5 text-[clamp(2.2rem,4.8vw,3.6rem)]">
              <Words text={t('home.title1')} />{' '}
              <span className="relative inline-block">
                <Words text={t('home.title2')} className="bg-gradient-to-r from-teal via-teal-deep to-lavender bg-clip-text text-transparent" />
                <svg className="absolute inset-x-0 -bottom-2 h-3 w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 9c60-6 140-8 294-3" stroke="var(--color-sun)" strokeWidth="6" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="gs-fade lead mb-5">{t('home.lead')}</p>
            <p className="gs-fade mb-8 flex flex-wrap gap-x-3 gap-y-1 font-head text-xl font-semibold">
              {['learn', 'play', 'grow', 'belong'].map((w, i) => (
                <span key={w} className={['text-teal', 'text-leaf-deep', 'text-lavender', 'text-coral'][i]}>
                  {t(`home.${w}`)}
                  {i < 3 && <span className="ms-3 text-line">•</span>}
                </span>
              ))}
            </p>
            <div className="gs-fade flex flex-wrap items-center gap-3.5">
              <Link to="/book" className="btn btn-primary btn-lg">
                {t('nav.book')} <ArrowIcon />
              </Link>
              <Link to="/services" className="btn btn-ghost btn-lg bg-white/60 backdrop-blur hover:border-teal hover:bg-teal hover:text-white">
                {t('home.ctaServices')}
              </Link>
            </div>
            <ul className="gs-trust mt-9 grid list-none gap-x-5 gap-y-2.5 p-0 sm:grid-cols-2">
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
          <KidsScene label={t('home.sceneLabel')} bubble={t('home.bubble')} />
        </div>
      </section>

      {/* THERAPY STRIP */}
      <section className="relative -rotate-1 overflow-hidden border-y-4 border-white bg-ink py-4 text-white shadow-lift" aria-label={t('home.servicesKicker')}>
        <div dir="ltr" className="gs-marquee flex w-max gap-10 whitespace-nowrap">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-10" aria-hidden={copy === 1}>
              {[...services, ...services].map((s, i) => (
                <Link key={`${s.slug}-${i}`} to={`/services/${s.slug}`} tabIndex={copy === 1 || i >= services.length ? -1 : 0} dir="auto"
                  className="flex items-center gap-3 font-head text-xl font-semibold text-white no-underline hover:text-sun">
                  <span className="text-2xl">{s.icon}</span>
                  {L(s.name)}
                  <span className="ms-7 text-sun">✦</span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="pt-20 pb-6">
        <div className={`wrap grid gap-5 sm:grid-cols-2 ${stats.length === 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {stats.map((s) => (
            <div key={s.label} className="gs-reveal rounded-[28px] border border-white bg-white/70 p-6 shadow-soft backdrop-blur">
              <p className={`m-0 font-brand text-5xl font-bold ${s.color}`}>
                <span key={s.n} className="gs-count" data-to={s.n}>{s.n}</span>
              </p>
              <p className="m-0 mt-1 font-bold text-muted">{s.label}</p>
            </div>
          ))}
          <div className="gs-reveal rounded-[28px] bg-gradient-to-br from-teal to-teal-deep p-6 text-white shadow-soft">
            <p className="m-0 font-brand text-4xl font-bold">🌍 {t('home.statPlaceBig')}</p>
            <p className="m-0 mt-2 font-bold opacity-90">{t('home.statPlace')}</p>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="py-20">
        <div className="wrap">
          <div className="gs-reveal">
            <SectionHead kicker={t('home.servicesKicker')} title={t('home.servicesTitle')} lead={t('home.servicesLead')} center />
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-6">
            {services.map((s) => (
              <div key={s.slug} className="gs-card flex [&>*]:w-full">
                <ServiceCard service={s} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MADE FOR EVERY MIND */}
      <section className="relative overflow-hidden py-20">
        <div className="wrap relative overflow-hidden rounded-[40px] bg-gradient-to-br from-lavender-soft via-paper to-sky-soft px-6 py-14 sm:px-12">
          <span className="gs-float pointer-events-none absolute top-8 end-10 text-5xl" aria-hidden="true">🧩</span>
          <span className="gs-float pointer-events-none absolute bottom-8 start-8 text-4xl" aria-hidden="true">🎧</span>
          <span className="gs-float pointer-events-none absolute top-1/2 end-[40%] text-3xl opacity-60" aria-hidden="true">✨</span>
          <div className="gs-reveal">
            <SectionHead kicker={t('home.calmKicker')} title={t('home.calmTitle')} />
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              ['🌿', 'calm1', 'bg-leaf-soft'],
              ['⭐', 'calm2', 'bg-sun-soft'],
              ['🤝', 'calm3', 'bg-coral-soft'],
            ].map(([icon, k, bg]) => (
              <div key={k} className="gs-card rounded-[28px] bg-white/85 p-7 shadow-soft backdrop-blur transition-[translate,box-shadow] duration-300 ease-bounce hover:-translate-y-1 hover:shadow-lift">
                <span className={`mb-4 grid size-14 place-items-center rounded-2xl text-3xl ${bg}`}>{icon}</span>
                <h3 className="h3">{t(`home.${k}t`)}</h3>
                <p className="m-0 text-muted">{t(`home.${k}d`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="gs-steps relative border-y-2 border-dashed border-line bg-paper py-20">
        <div className="wrap relative">
          <div className="gs-reveal">
            <SectionHead kicker={t('home.stepsKicker')} title={t('home.stepsTitle')} center />
          </div>
          <div className="relative">
            {/* line joining the numbered circles; fills in as you scroll */}
            <div className="pointer-events-none absolute inset-x-[17%] top-[38px] hidden h-1.5 rounded-full bg-line lg:block" aria-hidden="true">
              <div className="gs-line h-full rounded-full bg-gradient-to-r from-coral via-teal to-lavender" />
            </div>
            <Steps prefix="home.step" count={3} />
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
          <div className="gs-reveal mb-9 flex flex-wrap items-end justify-between gap-5 [&>div]:mb-0">
            <SectionHead kicker={t('home.resourcesKicker')} title={t('home.resourcesTitle')} />
            <Link to="/resources" className="link-arrow">
              {t('home.resourcesCta')} <ArrowIcon />
            </Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6">
            {articles.map((a) => (
              <div key={a.slug} className="gs-card flex [&>*]:w-full">
                <ArticleCard article={a} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section className="py-9 pb-20">
        <div className="wrap">
          <div className="gs-reveal relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[40px] bg-teal bg-[radial-gradient(circle_at_92%_20%,rgb(255_200_87/0.35)_0_70px,transparent_71px),radial-gradient(circle_at_5%_110%,rgb(242_121_91/0.4)_0_90px,transparent_91px)] px-6 py-8 text-white sm:p-12">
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
    </div>
  );
}

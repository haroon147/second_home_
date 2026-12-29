import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { articles, faqs } from '../data/resources';
import { PageHero } from '../components/Bits';
import { ArrowIcon, PlusIcon } from '../components/Icons';

export function ArticleCard({ article: a, showLink = false }) {
  const { t, L } = useLang();
  return (
    <Link to={`/resources/${a.slug}`} className="card group flex flex-col overflow-hidden text-ink no-underline transition duration-300 ease-bounce hover:-translate-y-1.5 hover:shadow-lift">
      <span
        aria-hidden="true"
        className={`tint-${a.color} grid h-[150px] place-items-center bg-(--tint) bg-[radial-gradient(circle_at_20%_30%,rgb(255_255_255/0.7)_0_18px,transparent_19px),radial-gradient(circle_at_85%_75%,rgb(255_255_255/0.5)_0_28px,transparent_29px)] text-[64px] group-hover:animate-wiggle`}
      >
        {a.icon}
      </span>
      <div className="flex flex-1 flex-col p-6">
        <span className="mb-1.5 text-xs font-extrabold tracking-[0.08em] text-coral-deep uppercase ur:normal-case ur:tracking-normal">
          {a.readTime} {t('common.minRead')}
        </span>
        <h3 className="h3">{L(a.title)}</h3>
        <p className="flex-1 text-muted">{L(a.excerpt)}</p>
        {showLink && (
          <span className="link-arrow">
            {t('common.readArticle')} <ArrowIcon />
          </span>
        )}
      </div>
    </Link>
  );
}

export default function Resources() {
  const { t, L } = useLang();
  usePageTitle(t('resources.title'));
  const [open, setOpen] = useState(0);
  const sub = 'mb-6 text-[clamp(1.4rem,2.4vw,1.9rem)]';

  return (
    <>
      <PageHero color="green" kicker={t('nav.resources')} title={t('resources.title')} lead={t('resources.lead')} />

      <section className="py-20">
        <div className="wrap">
          <h2 className={sub}>{t('resources.articlesTitle')}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6">
            {articles.map((a) => (
              <ArticleCard key={a.slug} article={a} showLink />
            ))}
          </div>
        </div>
      </section>

      <section className="border-y-2 border-dashed border-line bg-paper py-20" id="faq">
        <div className="wrap-narrow">
          <h2 className={`${sub} text-center`}>{t('resources.faqTitle')}</h2>
          <div className="grid gap-3.5">
            {faqs.map((f, i) => {
              const isOpen = open === i;
              return (
                <div key={i} className={`overflow-hidden rounded-[20px] border-2 bg-white shadow-soft transition-colors ${isOpen ? 'border-teal-soft' : 'border-transparent'}`}>
                  <h3 className="m-0 text-[1.08rem]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                      onClick={() => setOpen(isOpen ? -1 : i)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-start font-head font-semibold"
                    >
                      <span>{L(f.q)}</span>
                      <PlusIcon className={`size-8 shrink-0 rounded-full p-1.5 transition duration-300 ease-bounce ${isOpen ? 'rotate-45 bg-sun' : 'bg-sun-soft'}`} />
                    </button>
                  </h3>
                  <div id={`faq-${i}`} className="px-6 pb-5 text-muted" hidden={!isOpen}>
                    <p className="m-0">{L(f.a)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

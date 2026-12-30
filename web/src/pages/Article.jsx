import { Link, useParams } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { articles, getArticle } from '../data/resources';
import { getService } from '../data/services';
import { CheckList, PageHero, SideCard } from '../components/Bits';
import { ArrowIcon } from '../components/Icons';
import NotFound from './NotFound';

/**
 * Article text written in the staff app: blocks separated by a blank line,
 * "## " starts a heading, lines starting with "- " make a list.
 */
export function parseBody(text) {
  const out = [];
  for (const block of String(text).replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const s = {};
    if (lines[0].startsWith('## ')) s.h = lines.shift().slice(3).trim();
    const items = lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
    const prose = lines.filter((l) => !l.startsWith('- ')).join(' ');
    if (prose) s.p = prose;
    if (items.length) s.list = items;
    out.push(s);
  }
  return out;
}

export default function Article() {
  const { slug } = useParams();
  const { t, L } = useLang();
  const a = getArticle(slug);
  usePageTitle(a ? L(a.title) : null);
  if (!a) return <NotFound />;

  const service = getService(a.service);
  const more = articles.filter((x) => x.slug !== slug);

  return (
    <>
      <PageHero color={a.color} kicker={<Link to="/resources">← {t('resources.back')}</Link>} title={L(a.title)} lead={L(a.excerpt)}>
        <span className="pill mt-2">{a.icon} {a.readTime} {t('common.minRead')}</span>
      </PageHero>

      <section className="py-20">
        <div className="wrap grid items-start gap-12 lg:grid-cols-[1fr_360px]">
          <article className="text-[1.08rem]">
            {(L(a.body) ? parseBody(L(a.body)) : a.sections).map((s, i) => (
              <div key={i}>
                {s.h && <h2 className="mt-9 mb-4 text-[1.55rem]">{L(s.h)}</h2>}
                {s.p && <p className={i === 0 ? 'text-xl' : ''}>{L(s.p)}</p>}
                {s.list && <CheckList items={Array.isArray(s.list) ? s.list : L(s.list)} className="mb-4" />}
              </div>
            ))}
            <p className="mt-6 rounded-[14px] bg-sun-soft px-[18px] py-3 text-sm text-muted">{t('resources.disclaimer')}</p>
          </article>

          <aside className="grid gap-5 lg:sticky lg:top-[100px]">
            {service && (
              <SideCard tint={service.color} title={t('resources.related')}>
                <p className="mb-2 font-head text-[1.3rem] font-semibold">{service.icon} {L(service.name)}</p>
                <p>{L(service.short)}</p>
                <Link to={`/book?service=${service.slug}`} className="btn btn-primary btn-block">
                  {t('common.bookNow')} <ArrowIcon />
                </Link>
              </SideCard>
            )}
            <SideCard title={t('resources.articlesTitle')}>
              <ul className="m-0 grid list-none gap-2 p-0">
                {more.map((m) => (
                  <li key={m.slug}>
                    <Link to={`/resources/${m.slug}`} className="flex gap-2 rounded-xl bg-cream px-3 py-2 font-bold text-ink no-underline transition-colors hover:bg-sun-soft">
                      <span aria-hidden="true">{m.icon}</span> {L(m.title)}
                    </Link>
                  </li>
                ))}
              </ul>
            </SideCard>
          </aside>
        </div>
      </section>
    </>
  );
}

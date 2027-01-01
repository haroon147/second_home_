import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { getService, services } from '../data/services';
import { packages, sessionFees } from '../data/fees';
import { CheckList, PageHero } from '../components/Bits';
import { ArrowIcon, LockIcon } from '../components/Icons';
import { formatFee, useLive } from '../lib/live';
import { isPlaceholder } from '../lib/text';

export default function Fees() {
  const { t, L, lang } = useLang();
  // "33000" → "Rs 33,000"; an unfilled "[price]" → "Price on request".
  const packagePrice = (v) => {
    const n = Number(String(v ?? '').replace(/[^\d.]/g, ''));
    return isPlaceholder(String(v)) || !n ? t('common.askPrice') : formatFee(n, lang);
  };
  usePageTitle(t('fees.title'));
  const { services: live } = useLive();
  // Live fee (set by the admin in the staff app) wins over the built-in placeholder.
  const feeOf = (f) => {
    const s = live[f.slug];
    if (typeof s?.fee === 'number' && s.fee > 0) return formatFee(s.fee, lang);
    return /\[/.test(f.fee) ? t('book.feeAtClinic') : f.fee;
  };
  // Once the admin's list has loaded it decides which services are shown (added, hidden or deleted ones
  // included); before that the built-in list is used. Rows without a known service are skipped.
  const rows = (Object.keys(live).length
    ? services.map((s) => sessionFees.find((f) => f.slug === s.slug) || { slug: s.slug, fee: '[', unit: s.unit })
    : sessionFees
  ).filter((f) => getService(f.slug) && live[f.slug]?.active !== false);
  const sub = 'mb-6 text-[clamp(1.4rem,2.4vw,1.9rem)]';

  return (
    <>
      <PageHero color="yellow" kicker={t('nav.fees')} title={t('fees.title')} lead={t('fees.lead')} />

      <section className="py-20">
        <div className="wrap">
          <h2 className={sub}>{t('fees.packagesTitle')}</h2>
          <div className="mb-16 grid items-stretch gap-6 pt-4 md:grid-cols-3">
            {packages.map((p) => (
              <article key={p.id} className={`card relative flex flex-col border-[3px] p-8 ${p.featured ? 'border-coral md:-translate-y-2' : 'border-transparent'}`}>
                {p.featured && (
                  <span className="absolute -top-4 start-1/2 -translate-x-1/2 rounded-full bg-coral px-4 py-1.5 text-sm font-extrabold whitespace-nowrap text-white rtl:translate-x-1/2">
                    {t('fees.popular')}
                  </span>
                )}
                <span className="text-[40px]" aria-hidden="true">{p.icon}</span>
                <h3 className="h3">{L(p.name)}</h3>
                <p className="mb-[18px] font-brand text-[1.8rem] font-semibold text-teal-deep">{packagePrice(p.price)}</p>
                <CheckList items={L(p.features)} className="mb-6 flex-1 content-start" />
                <Link to="/book" className={`btn btn-block ${p.featured ? 'btn-primary' : 'btn-ghost'}`}>
                  {t('fees.choose')} <ArrowIcon />
                </Link>
              </article>
            ))}
          </div>

          <h2 className={sub}>{t('fees.tableTitle')}</h2>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse [&_td]:border-b [&_td]:border-line [&_td]:px-[22px] [&_td]:py-4 [&_th]:border-b [&_th]:border-line [&_th]:px-[22px] [&_th]:py-4 [&_th]:text-start [&_tr:last-child>*]:border-b-0">
              <thead>
                <tr className="bg-teal text-sm text-white">
                  <th scope="col">{t('fees.colService')}</th>
                  <th scope="col">{t('fees.colFee')}</th>
                  <th scope="col"><span className="sr-only">{t('common.bookNow')}</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((f) => {
                  const s = getService(f.slug);
                  return (
                    <tr key={f.slug} className="transition-colors hover:bg-paper">
                      <th scope="row">
                        <Link to={`/services/${s.slug}`} className="font-bold text-ink no-underline">
                          <span aria-hidden="true">{s.icon}</span> {L(s.name)}
                        </Link>
                      </th>
                      <td>
                        <strong>{feeOf(f)}</strong> <span className="text-sm text-muted">{L(live[f.slug]?.unit || f.unit)}</span>
                      </td>
                      <td className="text-end">
                        <Link to={`/book?service=${s.slug}`} className="link-arrow">{t('common.bookNow')} <ArrowIcon /></Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 rounded-[14px] bg-sun-soft px-[18px] py-3 text-sm text-muted">{t('fees.note')}</p>

          <div className="mt-12 flex flex-wrap items-center gap-[22px] rounded-[32px] bg-coral-soft p-8">
            <span className="grid size-[54px] shrink-0 place-items-center rounded-[18px] bg-white text-coral-deep shadow-soft"><LockIcon /></span>
            <div className="min-w-[220px] flex-1">
              <h3 className="h3">{t('fees.concessionTitle')}</h3>
              <p className="m-0">{t('fees.concessionText')}</p>
            </div>
            <Link to="/concession" className="btn btn-dark">{t('home.concessionCta')} <ArrowIcon /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

import { useLang, usePageTitle } from '../i18n';
import { services } from '../data/services';
import { PageHero, ServiceCard } from '../components/Bits';

export default function Services() {
  const { t } = useLang();
  usePageTitle(t('services.title'));
  return (
    <>
      <PageHero kicker="Second Home" title={t('services.title')} lead={t('services.lead')} />
      <section className="py-20">
        <div className="wrap grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-6">
          {services.map((s) => (
            <ServiceCard key={s.slug} service={s} />
          ))}
        </div>
      </section>
    </>
  );
}

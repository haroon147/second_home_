import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';

export default function NotFound() {
  const { t } = useLang();
  usePageTitle(t('notFound.title'));
  return (
    <section className="py-[90px]">
      <div className="wrap-narrow text-center [&_.lead]:mx-auto">
        <div className="animate-bob text-[90px]" aria-hidden="true">🎈</div>
        <h1 className="h1 mb-4">{t('notFound.title')}</h1>
        <p className="lead mb-7">{t('notFound.text')}</p>
        <Link to="/" className="btn btn-primary">{t('nav.home')}</Link>
      </div>
    </section>
  );
}

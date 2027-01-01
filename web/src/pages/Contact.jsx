import { useState } from 'react';
import { useLang, usePageTitle } from '../i18n';
import { clinic, mapsLink, waLink } from '../data/clinic';
import { isPlaceholder } from '../lib/text';
import { PageHero } from '../components/Bits';
import Field from '../components/Field';
import { ClockIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from '../components/Icons';

function InfoCard({ icon: Icon, tint, title, children }) {
  return (
    <div className="flex gap-[18px] rounded-[22px] bg-white p-6 shadow-soft">
      <span className={`tint-${tint} grid size-[52px] shrink-0 place-items-center rounded-2xl bg-(--tint)`}><Icon /></span>
      <div className="min-w-0 flex-1">
        <h3 className="h3 mb-1">{title}</h3>
        {children}
      </div>
    </div>
  );
}

export default function Contact() {
  const { t, L } = useLang();
  usePageTitle(t('nav.contact'));
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});

  const onSubmit = (e) => {
    e.preventDefault();
    const err = {};
    if (!name.trim()) err.name = t('common.required');
    if (!message.trim()) err.message = t('common.required');
    setErrors(err);
    if (Object.keys(err).length) return;
    window.open(waLink(`Hello Second Home, this is ${name}.\n\n${message}`), '_blank', 'noopener');
  };

  return (
    <>
      <PageHero color="teal" kicker={t('nav.contact')} title={t('contact.title')} lead={t('contact.lead')}>
        <div className="mt-6 flex flex-wrap gap-3.5">
          <a className="btn btn-whatsapp btn-lg" href={waLink()} target="_blank" rel="noreferrer">
            <WhatsAppIcon /> {t('common.whatsapp')}
          </a>
          <a className="btn btn-light btn-lg" href={clinic.phoneHref}>
            <PhoneIcon /> <span dir="ltr">{clinic.phoneDisplay}</span>
          </a>
        </div>
      </PageHero>

      <section className="py-20">
        <div className="wrap grid items-start gap-8 lg:grid-cols-[1fr_1.2fr]">
          <div className="grid gap-[18px]">
            <InfoCard icon={PinIcon} tint="coral" title={t('contact.address')}>
              <p className="mb-1">{L(clinic.address)}</p>
              <a href={mapsLink()} target="_blank" rel="noreferrer" className="link-arrow">{t('contact.directions')} →</a>
            </InfoCard>
            <InfoCard icon={ClockIcon} tint="yellow" title={t('contact.hours')}>
              <ul className="m-0 grid list-none gap-1 p-0">
                {clinic.hours.map((h, i) => (
                  <li key={i} className="flex flex-wrap justify-between gap-x-[18px]">
                    <span>{L(h.days)}</span>
                    <strong>{isPlaceholder(L(h.time)) ? t('common.callToConfirm') : L(h.time)}</strong>
                  </li>
                ))}
              </ul>
            </InfoCard>
            <InfoCard icon={PhoneIcon} tint="teal" title={t('contact.phone')}>
              <p className="m-0"><a href={clinic.phoneHref} dir="ltr">{clinic.phoneDisplay}</a></p>
            </InfoCard>
            {!isPlaceholder(clinic.email) && (
              <InfoCard icon={MailIcon} tint="lavender" title={t('contact.email')}>
                <p className="m-0">{clinic.email}</p>
              </InfoCard>
            )}
          </div>

          <div className="grid gap-[22px]">
            <div className="aspect-[16/10] overflow-hidden rounded-[32px] border-[6px] border-white bg-teal-soft shadow-soft">
              <iframe
                title="Second Home location map"
                src={`https://www.google.com/maps?q=${encodeURIComponent(clinic.mapQuery)}&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block size-full border-0"
              />
            </div>
            <form className="card p-7" onSubmit={onSubmit} noValidate>
              <h3 className="h3">{t('contact.formTitle')}</h3>
              <p className="text-sm text-muted">{t('contact.formText')}</p>
              <Field id="cname" label={t('contact.name')} error={errors.name}>
                <input id="cname" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
              <Field id="cmsg" label={t('contact.message')} error={errors.message}>
                <textarea id="cmsg" rows={4} className="input min-h-24 resize-y" value={message} onChange={(e) => setMessage(e.target.value)} />
              </Field>
              <button type="submit" className="btn btn-whatsapp btn-block">
                <WhatsAppIcon /> {t('contact.send')}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}

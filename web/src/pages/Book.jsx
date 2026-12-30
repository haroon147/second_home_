import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { getService, services } from '../data/services';
import { getMember, team } from '../data/team';
import { clinic, waLink } from '../data/clinic';
import { makeRef, submitBooking } from '../lib/submit';
import { PageHero, SideCard } from '../components/Bits';
import Field, { FieldError, Legend, SendFailed, isValidPkPhone } from '../components/Field';
import Success from '../components/Success';
import { ArrowIcon, WhatsAppIcon } from '../components/Icons';

const toISODate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** A row of pill-shaped radio buttons. */
function Choices({ label, value, options, onChange, id }) {
  return (
    <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={label} id={id} tabIndex={-1}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} disabled={o.disabled} className="choice" onClick={() => onChange(o.value)} dir={o.dir}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export { Choices };

export default function Book() {
  const { t, L, lang } = useLang();
  usePageTitle(t('book.title'));
  const [params] = useSearchParams();

  const initialService = getService(params.get('service')) ? params.get('service') : '';
  const initialClinician = getMember(params.get('clinician'))?.services.includes(initialService) ? params.get('clinician') : 'any';

  const [form, setForm] = useState({
    service: initialService,
    clinician: initialClinician,
    mode: params.get('mode') === 'online' && getService(initialService)?.online !== false ? 'online' : 'clinic',
    date: '',
    time: '',
    childName: '',
    childAge: '',
    parentName: '',
    phone: '',
    confirmVia: 'whatsapp',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | done
  const [ref, setRef] = useState('');

  const minDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return toISODate(d);
  }, []);

  const selected = getService(form.service);
  const clinicians = team.filter((m) => m.services.includes(form.service));
  const canOnline = selected ? selected.online : true;

  const set = (key, value) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'service') {
        next.clinician = 'any';
        if (!getService(value)?.online) next.mode = 'clinic';
      }
      return next;
    });
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.service) e.service = t('common.choose');
    if (!form.date) e.date = t('common.required');
    if (!form.time) e.time = t('common.choose');
    if (!form.childName.trim()) e.childName = t('common.required');
    if (!form.childAge.trim()) e.childAge = t('common.required');
    if (!form.parentName.trim()) e.parentName = t('common.required');
    if (!isValidPkPhone(form.phone)) e.phone = t('common.phoneInvalid');
    return e;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(Object.keys(e)[0])?.focus();
      return;
    }
    setStatus('sending');
    const reference = makeRef();
    try {
      await submitBooking({ ...form, reference, language: lang });
    } catch (err) {
      console.error('Booking could not be saved', err);
      setStatus('error');
      return;
    }
    setRef(reference);
    setStatus('done');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clinicianName = form.clinician === 'any' ? t('book.anyClinician') : L(getMember(form.clinician)?.name);
  const prettyDate = form.date
    ? new Date(form.date + 'T00:00').toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const modeLabel = form.mode === 'online' ? t('book.modeOnline') : t('book.modeClinic');

  if (status === 'done') {
    const waText = [
      `Appointment request ${ref}`,
      `Service: ${selected.name.en}`,
      `Clinician: ${form.clinician === 'any' ? 'Any available' : getMember(form.clinician).name.en}`,
      `Mode: ${form.mode === 'online' ? 'Online video' : 'At the clinic'}`,
      `Date: ${form.date} at ${form.time}`,
      `Child: ${form.childName} (${form.childAge})`,
      `Parent: ${form.parentName}, ${form.phone}`,
      `Confirm by: ${form.confirmVia === 'whatsapp' ? 'WhatsApp' : 'SMS'}`,
      form.notes && `Notes: ${form.notes}`,
    ]
      .filter(Boolean)
      .join('\n');

    const rows = [
      [t('book.service'), L(selected.name)],
      [t('book.clinician'), clinicianName],
      [t('book.mode'), modeLabel],
      [t('book.date'), <>{prettyDate} · <span dir="ltr">{form.time}</span></>],
      [t('book.childName'), `${form.childName} (${form.childAge})`],
    ];

    return (
      <Success title={t('book.successTitle')}>
        <p className="lead">
          {t('book.successText', { via: form.confirmVia === 'whatsapp' ? t('book.whatsapp') : t('book.sms') })}{' '}
          <strong className="rounded-lg bg-sun-soft px-2.5 py-0.5 font-[Nunito]" dir="ltr">{ref}</strong>
        </p>
        <dl className="my-7 grid gap-x-5 gap-y-0.5 rounded-[22px] bg-cream px-6 py-5 text-start sm:grid-cols-[auto_1fr] sm:gap-y-2.5">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-extrabold text-muted">{k}</dt>
              <dd className="m-0 mb-2.5 sm:mb-0">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap justify-center gap-3.5">
          <a className="btn btn-whatsapp" href={waLink(waText)} target="_blank" rel="noreferrer">
            <WhatsAppIcon /> {t('book.sendWa')}
          </a>
          <Link to="/" className="btn btn-ghost">{t('nav.home')}</Link>
        </div>
      </Success>
    );
  }

  return (
    <>
      <PageHero kicker={t('nav.book')} title={t('book.title')} lead={t('book.lead')} color="sky" />
      <section className="py-20">
        <div className="wrap grid items-start gap-10 lg:grid-cols-[1fr_340px]">
          <form className="card p-5 sm:p-9" onSubmit={onSubmit} noValidate>
            {/* STEP 1 */}
            <fieldset className="mb-8">
              <Legend n={1}>{t('book.step1')}</Legend>
              <Field id="service" label={t('book.service')} error={errors.service}>
                <select id="service" className="input" value={form.service} onChange={(e) => set('service', e.target.value)} aria-invalid={!!errors.service}>
                  <option value="">{t('common.select')}</option>
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>{L(s.name)}</option>
                  ))}
                </select>
              </Field>
              <Field id="clinician" label={t('book.clinician')}>
                <select id="clinician" className="input" value={form.clinician} onChange={(e) => set('clinician', e.target.value)} disabled={!form.service}>
                  <option value="any">{t('book.anyClinician')}</option>
                  {clinicians.map((m) => (
                    <option key={m.id} value={m.id}>{L(m.name)} — {L(m.role)}</option>
                  ))}
                </select>
              </Field>
              <div className="mb-[18px]">
                <span className="field-label">{t('book.mode')}</span>
                <Choices
                  label={t('book.mode')}
                  value={form.mode}
                  onChange={(v) => set('mode', v)}
                  options={[
                    { value: 'clinic', label: `🏡 ${t('book.modeClinic')}` },
                    { value: 'online', label: `💻 ${t('book.modeOnline')}`, disabled: !canOnline },
                  ]}
                />
                {!canOnline && <small className="mt-1.5 block text-sm text-muted">{t('book.notOnline')}</small>}
              </div>
            </fieldset>

            {/* STEP 2 */}
            <fieldset className="mb-8">
              <Legend n={2}>{t('book.step2')}</Legend>
              <Field id="date" label={t('book.date')} error={errors.date}>
                <input id="date" type="date" className="input" min={minDate} value={form.date} onChange={(e) => set('date', e.target.value)} aria-invalid={!!errors.date} />
              </Field>
              <div className="mb-[18px]">
                <span className="field-label">{t('book.time')}</span>
                <div className="[&>div]:grid [&>div]:grid-cols-[repeat(auto-fill,minmax(88px,1fr))] [&_button]:font-[Nunito]">
                  <Choices id="time" label={t('book.time')} value={form.time} onChange={(v) => set('time', v)} options={clinic.slots.map((s) => ({ value: s, label: s, dir: 'ltr' }))} />
                </div>
                {errors.time && <FieldError>{errors.time}</FieldError>}
              </div>
            </fieldset>

            {/* STEP 3 */}
            <fieldset className="mb-8">
              <Legend n={3}>{t('book.step3')}</Legend>
              <div className="grid sm:grid-cols-2 sm:gap-x-[18px]">
                <Field id="childName" label={t('book.childName')} error={errors.childName}>
                  <input id="childName" className="input" value={form.childName} onChange={(e) => set('childName', e.target.value)} autoComplete="off" aria-invalid={!!errors.childName} />
                </Field>
                <Field id="childAge" label={t('book.childAge')} error={errors.childAge}>
                  <input id="childAge" className="input" value={form.childAge} placeholder={t('book.agePh')} onChange={(e) => set('childAge', e.target.value)} aria-invalid={!!errors.childAge} />
                </Field>
                <Field id="parentName" label={t('book.parentName')} error={errors.parentName}>
                  <input id="parentName" className="input" value={form.parentName} onChange={(e) => set('parentName', e.target.value)} autoComplete="name" aria-invalid={!!errors.parentName} />
                </Field>
                <Field id="phone" label={t('book.phone')} error={errors.phone}>
                  <input id="phone" type="tel" dir="ltr" inputMode="tel" className="input" value={form.phone} placeholder={t('book.phonePh')} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" aria-invalid={!!errors.phone} />
                </Field>
              </div>
              <div className="mb-[18px]">
                <span className="field-label">{t('book.confirmVia')}</span>
                <Choices
                  label={t('book.confirmVia')}
                  value={form.confirmVia}
                  onChange={(v) => set('confirmVia', v)}
                  options={[
                    { value: 'whatsapp', label: `💬 ${t('book.whatsapp')}` },
                    { value: 'sms', label: `📱 ${t('book.sms')}` },
                  ]}
                />
              </div>
              <Field id="notes" label={t('book.notes')} optional>
                <textarea id="notes" rows={3} className="input min-h-24 resize-y" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
              </Field>
            </fieldset>

            {status === 'error' && <SendFailed waHref={waLink()} phoneHref={clinic.phoneHref} phoneDisplay={clinic.phoneDisplay} />}
            <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? t('common.sending') : t('book.submit')} {status !== 'sending' && <ArrowIcon />}
            </button>
          </form>

          <aside className="max-lg:order-first">
            <SideCard tint="sky" title={t('book.summary')} className="lg:sticky lg:top-[100px]">
              <ul className="m-0 grid list-none gap-3 p-0">
                {[
                  [t('book.service'), selected ? `${selected.icon} ${L(selected.name)}` : '—'],
                  [t('book.clinician'), form.service ? clinicianName : '—'],
                  [t('book.mode'), modeLabel],
                  [t('book.date'), prettyDate || '—'],
                  [t('book.time'), form.time || '—'],
                ].map(([k, v]) => (
                  <li key={k} className="flex flex-col">
                    <span className="text-xs font-bold text-muted">{k}</span>
                    <strong>{v}</strong>
                  </li>
                ))}
              </ul>
              <hr className="my-[18px] border-0 border-t-2 border-dashed border-ink/15" />
              <p className="m-0 text-sm text-muted">
                {t('book.concessionHint')} <Link to="/concession">{t('nav.concession')} →</Link>
              </p>
            </SideCard>
          </aside>
        </div>
      </section>
    </>
  );
}

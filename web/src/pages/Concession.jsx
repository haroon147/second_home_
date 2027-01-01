import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { services } from '../data/services';
import { clinic, waLink } from '../data/clinic';
import { submitConcession } from '../lib/submit';
import { isPlaceholder } from '../lib/text';
import { PageHero, SideCard } from '../components/Bits';
import Field, { FieldError, Legend, SendFailed, isValidPkPhone } from '../components/Field';
import Success from '../components/Success';
import { ArrowIcon, LockIcon, UploadIcon } from '../components/Icons';

const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export default function Concession() {
  const { t, L, lang } = useLang();
  usePageTitle(t('concession.title'));
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    childName: '',
    childAge: '',
    parentName: '',
    phone: '',
    service: '',
    reasonType: '',
    reason: '',
    consent: false,
  });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const problem = !TYPES.includes(f.type) ? t('concession.fileType') : f.size > MAX_SIZE ? t('concession.fileTooBig') : null;
    if (problem) {
      setErrors((x) => ({ ...x, file: problem }));
      e.target.value = '';
      return;
    }
    setErrors((x) => ({ ...x, file: undefined }));
    setFile(f);
  };

  const removeFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!form.childName.trim()) e.childName = t('common.required');
    if (!form.childAge.trim()) e.childAge = t('common.required');
    if (!form.parentName.trim()) e.parentName = t('common.required');
    if (!isValidPkPhone(form.phone)) e.phone = t('common.phoneInvalid');
    if (!form.service) e.service = t('common.choose');
    if (!form.reasonType) e.reasonType = t('common.choose');
    if (!form.consent) e.consent = t('concession.consentErr');
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(Object.keys(e)[0])?.focus();
      return;
    }
    setStatus('sending');
    try {
      await submitConcession({ ...form, language: lang }, file);
    } catch (err) {
      console.error('Concession request could not be saved', err);
      setStatus('error');
      return;
    }
    setStatus('done');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (status === 'done') {
    return (
      <Success title={t('concession.successTitle')}>
        <p className="lead mb-7">{t('concession.successText', { days: clinic.concessionDays })}</p>
        <div className="flex flex-wrap justify-center gap-3.5">
          <Link to="/" className="btn btn-primary">{t('nav.home')}</Link>
          <Link to="/resources" className="btn btn-ghost">{t('nav.resources')}</Link>
        </div>
      </Success>
    );
  }

  const policy = [
    ['whoCan', t('concession.whoCanV')],
    ['discount', t('concession.discountV')],
    ['docs', t('concession.docsV')],
    ['reviewer', t('concession.reviewerV')],
    ['decision', t('concession.decisionV', { days: clinic.concessionDays })],
  ];

  return (
    <>
      <PageHero color="coral" kicker={t('nav.concession')} title={t('concession.title')} lead={t('concession.lead')} />
      <section className="py-20">
        <div className="wrap grid items-start gap-10 lg:grid-cols-[1fr_340px]">
          <form className="card p-5 sm:p-9" onSubmit={onSubmit} noValidate>
            <div className="mb-8 flex gap-4 rounded-[20px] bg-leaf-soft p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-white text-leaf-deep"><LockIcon /></span>
              <div>
                <strong>{t('concession.privacyTitle')}</strong>
                <p className="mt-1 mb-0 text-[0.95rem]">{t('concession.privacyText')}</p>
              </div>
            </div>

            <fieldset className="mb-8">
              <Legend n={1}>{t('concession.childSection')}</Legend>
              <div className="grid sm:grid-cols-2 sm:gap-x-[18px]">
                <Field id="childName" label={t('book.childName')} error={errors.childName}>
                  <input id="childName" className="input" value={form.childName} onChange={(e) => set('childName', e.target.value)} autoComplete="off" />
                </Field>
                <Field id="childAge" label={t('book.childAge')} error={errors.childAge}>
                  <input id="childAge" className="input" value={form.childAge} placeholder={t('book.agePh')} onChange={(e) => set('childAge', e.target.value)} />
                </Field>
                <Field id="parentName" label={t('book.parentName')} error={errors.parentName}>
                  <input id="parentName" className="input" value={form.parentName} onChange={(e) => set('parentName', e.target.value)} autoComplete="name" />
                </Field>
                <Field id="phone" label={t('book.phone')} error={errors.phone}>
                  <input id="phone" type="tel" dir="ltr" inputMode="tel" className="input" value={form.phone} placeholder={t('book.phonePh')} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
                </Field>
              </div>
            </fieldset>

            <fieldset className="mb-8">
              <Legend n={2}>{t('concession.requestSection')}</Legend>
              <Field id="service" label={t('concession.serviceNeeded')} error={errors.service}>
                <select id="service" className="input" value={form.service} onChange={(e) => set('service', e.target.value)}>
                  <option value="">{t('common.select')}</option>
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>{L(s.name)}</option>
                  ))}
                </select>
              </Field>
              <Field id="reasonType" label={t('concession.reasonType')} error={errors.reasonType}>
                <select id="reasonType" className="input" value={form.reasonType} onChange={(e) => set('reasonType', e.target.value)}>
                  <option value="">{t('common.select')}</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={`reason${n}`}>{t(`concession.reason${n}`)}</option>
                  ))}
                </select>
              </Field>
              <Field id="reason" label={t('concession.reason')} optional>
                <textarea id="reason" rows={4} className="input min-h-24 resize-y" value={form.reason} placeholder={t('concession.reasonPh')} onChange={(e) => set('reason', e.target.value)} />
              </Field>

              <Field id="document" label={t('concession.upload')} optional error={errors.file}>
                {file ? (
                  <div className="flex items-center justify-between gap-3 rounded-[14px] bg-teal-soft px-4 py-3 font-bold break-all">
                    <span>📄 {file.name}</span>
                    <button type="button" onClick={removeFile} className="shrink-0 cursor-pointer rounded-[10px] bg-white px-3 py-1.5 font-bold">
                      {t('concession.uploadRemove')}
                    </button>
                  </div>
                ) : (
                  <label htmlFor="document" className="flex cursor-pointer flex-col items-center gap-1 rounded-[18px] border-2 border-dashed border-line bg-paper p-6 text-center font-bold transition hover:border-teal hover:bg-teal-soft">
                    <UploadIcon className="size-[30px] text-teal" />
                    <span>{t('concession.uploadBtn')}</span>
                    <small className="font-semibold text-muted">{t('concession.uploadHint')}</small>
                  </label>
                )}
                <input ref={fileRef} id="document" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={onFile} className="sr-only" />
              </Field>

              <div className="mb-[18px]">
                <label className="flex cursor-pointer items-start gap-3 font-semibold">
                  <input id="consent" type="checkbox" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} className="mt-1 size-[22px] shrink-0 accent-teal" />
                  <span>{t('concession.consent')}</span>
                </label>
                {errors.consent && <FieldError>{errors.consent}</FieldError>}
              </div>
            </fieldset>

            {status === 'error' && <SendFailed waHref={waLink()} phoneHref={clinic.phoneHref} phoneDisplay={clinic.phoneDisplay} />}
            <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? t('common.sending') : t('concession.submit')} {status !== 'sending' && <ArrowIcon />}
            </button>
          </form>

          <aside className="max-lg:order-first">
            <SideCard tint="coral" title={t('concession.policyTitle')} className="lg:sticky lg:top-[100px]">
              <dl className="m-0 grid gap-3.5">
                {policy.filter(([, v]) => !isPlaceholder(v)).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm font-extrabold">{t(`concession.${k}`)}</dt>
                    <dd className="m-0 mt-0.5 opacity-85">{v}</dd>
                  </div>
                ))}
              </dl>
            </SideCard>
          </aside>
        </div>
      </section>
    </>
  );
}

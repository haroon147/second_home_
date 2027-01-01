import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { getService, services as staticServices } from '../data/services';
import { clinic, waLink } from '../data/clinic';
import { doctorsFor, formatFee, useLive } from '../lib/live';
import { freeSlots, openDays, parseYmd, ymd } from '../lib/schedule';
import { MAX_FILE, SlotTakenError, makeRef, okFileType, submitBooking, watchTaken } from '../lib/submit';
import { PageHero, SideCard } from '../components/Bits';
import Field, { FieldError, Legend, SendFailed, isValidPkPhone } from '../components/Field';
import Success from '../components/Success';
import { ArrowIcon, WhatsAppIcon } from '../components/Icons';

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


const niceTime = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export default function Book() {
  const { t, L, lang } = useLang();
  usePageTitle(t('book.title'));
  const [params] = useSearchParams();
  const live = useLive();
  const welcome = useLocation().state?.welcome;
  const cfg = live.config || {};
  const locale = lang === 'ur' ? 'ur-PK' : 'en-GB';

  // Bookable services: the admin's list (active only) once loaded, else the built-in list.
  const serviceList = useMemo(() => {
    const fromLive = Object.values(live.services)
      .filter((s) => s.active === true)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
      .map((s) => ({ slug: s.id, name: s.name || getService(s.id)?.name || s.id, icon: s.icon || getService(s.id)?.icon || '•', online: s.online === true, fee: s.fee }));
    return fromLive.length ? fromLive : staticServices.map((s) => ({ slug: s.slug, name: s.name, icon: s.icon, online: s.online, fee: null }));
  }, [live.services]);
  const findService = (slug) => serviceList.find((s) => s.slug === slug);

  const [form, setForm] = useState(() => ({
    service: params.get('service') || '',
    doctor: params.get('doctor') || params.get('clinician') || 'any',
    mode: params.get('mode') === 'online' ? 'online' : 'clinic',
    date: '',
    time: '',
    childName: '',
    childAge: '',
    parentName: '',
    phone: '',
    confirmVia: 'whatsapp',
    notes: '',
    paymentMethod: '',
  }));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [done, setDone] = useState(null);
  const [taken, setTaken] = useState(null);

  const selected = findService(form.service);
  const canOnline = selected ? selected.online : true;
  const offering = doctorsFor(live.doctors, form.service);
  const candidates = form.doctor === 'any' ? offering : offering.filter((d) => d.id === form.doctor);
  const candidateKey = candidates.map((d) => d.id).join(',');
  // Changes whenever a doctor's timings, appointment length or leave days change (live from the staff app).
  const scheduleKey = JSON.stringify(candidates.map((d) => [d.id, d.schedule, d.slotMinutes, d.offDates]));
  const days = useMemo(() => openDays(candidates, Number(cfg.bookingDaysAhead) || 30), [scheduleKey, cfg.bookingDaysAhead]); // eslint-disable-line react-hooks/exhaustive-deps

  // Free times on the chosen day, live: { '09:00': doctor, ... } (first free doctor in list order).
  const timeOwners = useMemo(() => {
    if (!form.date || !taken) return {};
    const out = {};
    for (const d of candidates) for (const tm of freeSlots(d, parseYmd(form.date), taken[d.id] || [])) out[tm] ??= d;
    return out;
  }, [form.date, taken, scheduleKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const times = Object.keys(timeOwners).sort();
  const assigned = form.time ? timeOwners[form.time] : null;

  // Ways to pay: switched on by the admin, not switched off for the chosen day, and (for a transfer to the
  // doctor) the doctor has given their account details.
  const payDoctor = assigned || (form.doctor !== 'any' ? offering.find((d) => d.id === form.doctor) : null);
  const doctorAcct = payDoctor?.payAccount?.accountNumber ? payDoctor.payAccount : null;
  const switchedOn = [cfg.bankTransfer === true && 'bank', cfg.payToDoctor === true && 'doctor', cfg.payAtClinic === true && 'clinic'].filter(Boolean);
  const offToday = (m) => !!form.date && (cfg.payOff?.[m] || []).includes(form.date);
  const methods = switchedOn.filter((m) => !offToday(m) && (m !== 'doctor' || doctorAcct));
  const closedToday = switchedOn.filter(offToday);
  const withProof = form.paymentMethod === 'bank' || form.paymentMethod === 'doctor';
  const payName = (m) => t(m === 'bank' ? 'book.payBank' : m === 'doctor' ? 'book.payDoctor' : 'book.payClinic');
  const fee = live.services[form.service]?.fee;

  // Keep choices valid as data loads or changes.
  useEffect(() => {
    if (form.service && serviceList.length && !findService(form.service)) setForm((f) => ({ ...f, service: '' }));
  }, [serviceList]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (form.doctor !== 'any' && live.ready && !offering.some((d) => d.id === form.doctor)) setForm((f) => ({ ...f, doctor: 'any' }));
  }, [live.ready, form.service, live.doctors]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!canOnline && form.mode === 'online') setForm((f) => ({ ...f, mode: 'clinic' }));
  }, [canOnline, form.mode]);
  useEffect(() => {
    if (methods.length && !methods.includes(form.paymentMethod)) setForm((f) => ({ ...f, paymentMethod: methods.includes('clinic') ? 'clinic' : methods[0] }));
  }, [methods.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (form.date && !days.some((d) => ymd(d) === form.date)) setForm((f) => ({ ...f, date: '', time: '' }));
  }, [days]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (form.time && taken && !timeOwners[form.time]) setForm((f) => ({ ...f, time: '' }));
  }, [timeOwners]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!live.profile) return;
    setForm((f) => ({ ...f, parentName: f.parentName || live.profile.name || '', phone: f.phone || live.profile.phone || '' }));
  }, [live.profile]);

  // Watch the booked times of the candidate doctors for the chosen day.
  useEffect(() => {
    setTaken(null);
    if (!form.date || !candidates.length) return;
    let stop = () => {};
    let active = true;
    watchTaken(candidates.map((d) => d.id), form.date, (x) => active && setTaken(x)).then((s) => (active ? (stop = s) : s()));
    return () => {
      active = false;
      stop();
    };
  }, [form.date, candidateKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (key, value) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'service') Object.assign(next, { doctor: 'any', date: '', time: '' });
      if (key === 'doctor') Object.assign(next, { date: '', time: '' });
      if (key === 'date') next.time = '';
      return next;
    });
    setErrors((e) => ({ ...e, [key]: undefined }));
    if (status === 'error') setStatus('idle');
  };

  const validate = () => {
    const e = {};
    if (!form.service) e.service = t('common.choose');
    if (!form.date) e.date = t('common.choose');
    if (!form.time) e.time = t('common.choose');
    if (!form.childName.trim()) e.childName = t('common.required');
    if (!form.childAge.trim()) e.childAge = t('common.required');
    if (!form.parentName.trim()) e.parentName = t('common.required');
    if (!isValidPkPhone(form.phone)) e.phone = t('common.phoneInvalid');
    if (form.date && !methods.length) e.paymentMethod = t('book.noPayDay');
    else if (!methods.includes(form.paymentMethod)) e.paymentMethod = t('common.choose');
    if (withProof) {
      if (!file) e.proof = t('book.proofNeeded');
      else if (!okFileType(file) || file.size > MAX_FILE) e.proof = t('book.proofHint');
    }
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
    try {
      const saved = await submitBooking(
        { ...form, doctor: assigned, fee: typeof fee === 'number' ? fee : 0, reference: makeRef(), language: lang },
        withProof ? file : null,
      );
      setDone(saved);
      setStatus('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof SlotTakenError) {
        setStatus('idle');
        setForm((f) => ({ ...f, time: '' }));
        setErrors({ time: t('book.slotTaken') });
        document.getElementById('time')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      console.error('Booking could not be saved', err);
      setStatus('error');
    }
  };

  const prettyDate = (s, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => (s ? parseYmd(s).toLocaleDateString(locale, opts) : '');
  const modeLabel = form.mode === 'online' ? t('book.modeOnline') : t('book.modeClinic');
  const feeText = typeof fee === 'number' && fee > 0 ? formatFee(fee, lang) : t('book.feeAtClinic');
  const doctorLabel = assigned ? assigned.name : form.doctor === 'any' ? t('book.anyClinician') : offering.find((d) => d.id === form.doctor)?.name || '—';
  const via = form.confirmVia === 'whatsapp' ? t('book.whatsapp') : t('book.sms');

  if (status === 'done' && done) {
    const waText = [
      `Booking ${done.reference}`,
      `Service: ${L(selected?.name)}`,
      `With: ${done.doctorName}`,
      `Mode: ${done.mode === 'online' ? 'Online video' : 'At the clinic'}`,
      `Date: ${done.date} at ${done.time}`,
      `Child: ${done.childName} (${done.childAge})`,
      `Parent: ${done.parentName}, ${done.phone}`,
      `Payment: ${done.paymentMethod === 'bank' ? 'Online to the clinic (proof uploaded)' : done.paymentMethod === 'doctor' ? `Online to ${done.doctorName} (proof uploaded)` : 'At the clinic'}`,
    ].join('\n');
    const rows = [
      [t('book.service'), L(selected?.name)],
      [t('book.clinician'), done.doctorName],
      [t('book.mode'), modeLabel],
      [t('book.date'), <>{prettyDate(done.date)} · <span dir="ltr">{niceTime(done.time)}</span></>],
      [t('book.childName'), `${done.childName} (${done.childAge})`],
      [t('book.fee'), feeText],
    ];
    return (
      <Success title={t('book.successTitle')}>
        <p className="lead">
          {t('book.successPending', { via })}{' '}
          <strong className="rounded-lg bg-sun-soft px-2.5 py-0.5 font-[Nunito]" dir="ltr">{done.reference}</strong>
        </p>
        <p className="m-0 font-bold">
          {done.paymentMethod === 'bank' || done.paymentMethod === 'doctor' ? t('book.successBank') : typeof fee === 'number' && fee > 0 ? t('book.successClinic', { fee: feeText }) : ''}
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
          {live.user ? (
            <Link to="/account" className="btn btn-ghost">{t('book.track')}</Link>
          ) : (
            <Link to="/account?register=1" className="btn btn-ghost">{t('account.register')}</Link>
          )}
        </div>
        {!live.user && <p className="mt-4 text-sm text-muted">{t('book.trackHint')}</p>}
      </Success>
    );
  }

  const unavailable = live.ready && (live.error || !live.config);
  const noDoctors = live.ready && !unavailable && form.service && offering.length === 0;

  return (
    <>
      <PageHero kicker={t('nav.book')} title={t('book.title')} lead={t('book.lead')} color="sky" />
      <section className="py-20">
        <div className="wrap grid items-start gap-10 lg:grid-cols-[1fr_340px]">
          <form className="card p-5 sm:p-9" onSubmit={onSubmit} noValidate>
            {unavailable && <Notice>{t('book.unavailable')}</Notice>}
            {live.user ? (
              <div role="status" className="mb-6 flex items-center gap-3 rounded-2xl border-2 border-teal bg-teal-soft px-4 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal font-[Nunito] font-extrabold text-white" aria-hidden="true">
                  {(live.profile?.name || live.user.email || '?')[0].toUpperCase()}
                </span>
                <div className="text-sm">
                  {welcome === 'new' && <strong className="block text-base">{t('account.welcome', { name: (live.profile?.name || '').split(' ')[0] })}</strong>}
                  <span className="block font-bold text-teal-deep">{t('account.signedInAs')} {live.profile?.name || live.user.email}</span>
                  <span className="block text-muted">{t('account.youAreIn')}</span>
                </div>
              </div>
            ) : (
              live.authReady && (
                <p className="mb-6 rounded-2xl bg-cream px-4 py-3 text-sm">
                  {t('book.guestHint')} <Link to="/account?next=/book">{t('account.signIn')}</Link>. {t('book.guestHint2')}
                </p>
              )
            )}

            {/* STEP 1 */}
            <fieldset className="mb-8">
              <Legend n={1}>{t('book.step1')}</Legend>
              <Field id="service" label={t('book.service')} error={errors.service}>
                <select id="service" className="input" value={form.service} onChange={(e) => set('service', e.target.value)} aria-invalid={!!errors.service}>
                  <option value="">{t('common.select')}</option>
                  {serviceList.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {L(s.name)}{typeof s.fee === 'number' && s.fee > 0 ? ` — ${formatFee(s.fee, lang)}` : ''}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="doctor" label={t('book.clinician')}>
                <select id="doctor" className="input" value={form.doctor} onChange={(e) => set('doctor', e.target.value)} disabled={!form.service || offering.length === 0}>
                  <option value="any">{t('book.anyClinician')}</option>
                  {offering.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}{d.title ? ` — ${d.title}` : ''}</option>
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
              {noDoctors && (
                <Notice>
                  {t('book.noDoctors')} <a href={waLink(`Hello, I'd like to book ${L(selected?.name)}.`)} target="_blank" rel="noreferrer" className="font-bold">{t('common.whatsapp')}</a>
                </Notice>
              )}
            </fieldset>

            {/* STEP 2 */}
            <fieldset className="mb-8" disabled={!form.service || noDoctors}>
              <Legend n={2}>{t('book.step2')}</Legend>
              <div className="mb-[18px]">
                <span className="field-label">{t('book.day')}</span>
                {!live.ready && form.service ? (
                  <p className="text-muted">{t('book.loading')}</p>
                ) : form.service && candidates.length > 0 && days.length === 0 ? (
                  <p className="text-muted">{t('book.noDays')}</p>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-2" role="radiogroup" aria-label={t('book.day')} id="date" tabIndex={-1}>
                    {days.map((d) => {
                      const v = ymd(d);
                      return (
                        <button key={v} type="button" role="radio" data-date={v} aria-checked={form.date === v} className="choice shrink-0 px-3.5! py-2! text-center leading-tight" onClick={() => set('date', v)}>
                          <span className="block text-xs font-bold opacity-75">{d.toLocaleDateString(locale, { weekday: 'short' })}</span>
                          <span className="block font-[Nunito] text-lg font-extrabold">{d.getDate()}</span>
                          <span className="block text-xs">{d.toLocaleDateString(locale, { month: 'short' })}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {errors.date && <FieldError>{errors.date}</FieldError>}
              </div>
              <div className="mb-[18px]">
                <span className="field-label">{t('book.time')}</span>
                {!form.date ? (
                  <p className="text-muted">{t('book.pickDayFirst')}</p>
                ) : !taken ? (
                  <p className="text-muted">{t('book.loading')}</p>
                ) : times.length === 0 ? (
                  <p className="text-muted">{t('book.noTimes')}</p>
                ) : (
                  <div className="[&>div]:grid [&>div]:grid-cols-[repeat(auto-fill,minmax(100px,1fr))] [&_button]:font-[Nunito]">
                    <Choices id="time" label={t('book.time')} value={form.time} onChange={(v) => set('time', v)} options={times.map((s) => ({ value: s, label: niceTime(s), dir: 'ltr' }))} />
                  </div>
                )}
                {form.time && assigned && form.doctor === 'any' && <small className="mt-2 block font-bold text-teal-deep">{t('book.withDoctor', { name: assigned.name })}</small>}
                {errors.time && <FieldError>{errors.time}</FieldError>}
              </div>
            </fieldset>

            {/* STEP 3 */}
            <fieldset className="mb-8">
              <Legend n={3}>{t('book.step3')}</Legend>
              <div className="grid sm:grid-cols-2 sm:gap-x-[18px]">
                <Field id="childName" label={t('book.childName')} error={errors.childName}>
                  <input id="childName" className="input" value={form.childName} onChange={(e) => set('childName', e.target.value)} autoComplete="off" maxLength={100} aria-invalid={!!errors.childName} />
                </Field>
                <Field id="childAge" label={t('book.childAge')} error={errors.childAge}>
                  <input id="childAge" className="input" value={form.childAge} placeholder={t('book.agePh')} onChange={(e) => set('childAge', e.target.value)} maxLength={60} aria-invalid={!!errors.childAge} />
                </Field>
                <Field id="parentName" label={t('book.parentName')} error={errors.parentName}>
                  <input id="parentName" className="input" value={form.parentName} onChange={(e) => set('parentName', e.target.value)} autoComplete="name" maxLength={100} aria-invalid={!!errors.parentName} />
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
                <textarea id="notes" rows={3} maxLength={2000} className="input min-h-24 resize-y" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
              </Field>
            </fieldset>

            {/* STEP 4 */}
            <fieldset className="mb-8">
              <Legend n={4}>{t('book.step4')}</Legend>
              <p className="mb-4 flex items-baseline justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
                <span className="font-bold text-muted">{t('book.fee')}</span>
                <strong className="font-brand text-2xl text-teal-deep">{form.service ? feeText : '—'}</strong>
              </p>
              <span className="field-label">{t('book.payHow')}</span>
              <div className="mb-4 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]" role="radiogroup" id="paymentMethod" tabIndex={-1}>
                {methods.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={form.paymentMethod === m}
                    onClick={() => set('paymentMethod', m)}
                    className={`cursor-pointer rounded-2xl border-2 p-4 text-start transition-colors ${form.paymentMethod === m ? 'border-teal bg-teal-soft' : 'border-line bg-white hover:border-teal'}`}
                  >
                    <strong className="block">{{ bank: '🏦', doctor: '🩺', clinic: '🏡' }[m]} {payName(m)}</strong>
                    <span className="text-sm text-muted">
                      {m === 'bank' ? t('book.payBankText') : m === 'doctor' ? t('book.payDoctorText', { name: payDoctor?.name || '' }) : t('book.payClinicText')}
                    </span>
                  </button>
                ))}
              </div>
              {closedToday.length > 0 && (
                <p className="mb-4 rounded-2xl bg-sun-soft px-4 py-2.5 text-sm font-bold">
                  {t('book.payOffDay', { list: closedToday.map(payName).join(lang === 'ur' ? '، ' : ', ') })}
                </p>
              )}
              {errors.paymentMethod && <FieldError>{errors.paymentMethod}</FieldError>}

              {withProof && methods.includes(form.paymentMethod) && (
                <>
                  <div className="mb-4 rounded-2xl border-2 border-dashed border-teal bg-white p-4">
                    <strong className="mb-2 block">
                      {form.paymentMethod === 'doctor' ? t('book.doctorAcctTitle', { name: payDoctor?.name || '' }) : t('book.bankTitle')}
                    </strong>
                    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.95rem]">
                      {(() => {
                        const a = form.paymentMethod === 'doctor' ? doctorAcct || {} : cfg.bank || {};
                        return [
                          ['bankName', a.bankName],
                          ['accountTitle', a.accountTitle],
                          ['accountNumber', a.accountNumber],
                          ['iban', a.iban],
                        ];
                      })()
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="text-muted">{t(`book.${k}`)}</dt>
                            <dd className="m-0 font-[Nunito] font-extrabold select-all" dir="ltr">{v}</dd>
                          </div>
                        ))}
                    </dl>
                    {form.paymentMethod === 'bank' && L(cfg.bank?.note) && <p className="mt-2 mb-0 text-sm text-muted">{L(cfg.bank.note)}</p>}
                  </div>
                  <Field id="proof" label={t('book.proof')} error={errors.proof} hint={t('book.proofHint')}>
                    <input
                      id="proof"
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      className="input"
                      onChange={(e) => {
                        setFile(e.target.files?.[0] || null);
                        setErrors((x) => ({ ...x, proof: undefined }));
                      }}
                    />
                  </Field>
                </>
              )}
            </fieldset>

            {status === 'error' && <SendFailed waHref={waLink()} phoneHref={clinic.phoneHref} phoneDisplay={clinic.phoneDisplay} />}
            <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={status === 'sending' || unavailable || noDoctors}>
              {status === 'sending' ? t('common.sending') : t('book.submit')} {status !== 'sending' && <ArrowIcon />}
            </button>
          </form>

          <aside className="max-lg:order-first">
            <SideCard tint="sky" title={t('book.summary')} className="lg:sticky lg:top-[100px]">
              <ul className="m-0 grid list-none gap-3 p-0">
                {[
                  [t('book.service'), selected ? `${selected.icon} ${L(selected.name)}` : '—'],
                  [t('book.clinician'), form.service ? doctorLabel : '—'],
                  [t('book.mode'), modeLabel],
                  [t('book.date'), prettyDate(form.date) || '—'],
                  [t('book.time'), form.time ? niceTime(form.time) : '—'],
                  [t('book.fee'), form.service ? feeText : '—'],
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

function Notice({ children }) {
  return <div role="status" className="mb-6 rounded-2xl border-2 border-sun bg-sun-soft p-4 text-ink">{children}</div>;
}

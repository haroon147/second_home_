import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLang, usePageTitle } from '../i18n';
import { waLink } from '../data/clinic';
import { getService } from '../data/services';
import { formatFee, isAdminUser, useLive } from '../lib/live';
import { parseYmd } from '../lib/schedule';
import { authMessage, ensureParentProfile, registerParent, resetPassword, signInParent, signOutParent, updateParent, watchMyBookings } from '../lib/submit';
import { PageHero } from '../components/Bits';
import Field, { isValidPkPhone } from '../components/Field';
import { ArrowIcon, WhatsAppIcon } from '../components/Icons';

const statusTint = {
  pending: 'bg-sun-soft text-[#8a5a00]',
  confirmed: 'bg-teal-soft text-teal-deep',
  completed: 'bg-leaf-soft text-leaf-deep',
  no_show: 'bg-coral-soft text-coral-deep',
  cancelled: 'bg-coral-soft text-coral-deep',
  rejected: 'bg-coral-soft text-coral-deep',
  verified: 'bg-leaf-soft text-leaf-deep',
  submitted: 'bg-lavender-soft text-lavender',
  unpaid: 'bg-cream text-muted',
};

export default function Account() {
  const { t } = useLang();
  usePageTitle(t('account.title'));
  const live = useLive();

  return (
    <>
      <PageHero kicker={t('nav.account')} title={t('account.title')} lead={t('account.lead')} color="teal" />
      <section className="py-16">
        <div className="wrap max-w-3xl">
          {!live.authReady && !live.user ? (
            <p className="text-muted">{t('book.loading')}</p>
          ) : live.user ? (
            <SignedIn />
          ) : (
            <AuthForms />
          )}
        </div>
      </section>
    </>
  );
}

function AuthForms() {
  const { t } = useLang();
  const { setProfile } = useLive();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState(params.get('register') ? 'register' : 'signin');
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null); // { ok, text }
  const [busy, setBusy] = useState(false);
  const set = (k, v) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (mode === 'register' && !f.name.trim()) e.name = t('common.required');
    if (!f.email.includes('@')) e.email = t('account.badEmail');
    if (f.password.length < 6) e.password = t('account.weakPassword');
    if (mode === 'register' && f.phone.trim() && !isValidPkPhone(f.phone)) e.phone = t('common.phoneInvalid');
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setMsg(null);
    try {
      if (mode === 'register') setProfile(await registerParent(f));
      else await signInParent(f.email, f.password);
      // Signed in: go straight to booking (or back to where they came from).
      navigate(params.get('next') || '/book', { state: { welcome: mode === 'register' ? 'new' : 'back' } });
    } catch (err) {
      setMsg({ ok: false, text: authMessage(err, t) });
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!f.email.includes('@')) return setMsg({ ok: false, text: t('account.typeEmail') });
    try {
      await resetPassword(f.email);
      setMsg({ ok: true, text: t('account.resetSent') });
    } catch (err) {
      setMsg({ ok: false, text: authMessage(err, t) });
    }
  };

  return (
    <form className="card mx-auto max-w-md p-6 sm:p-8" onSubmit={submit} noValidate>
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-full bg-cream p-1" role="tablist">
        {['signin', 'register'].map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMsg(null); }}
            className={`cursor-pointer rounded-full py-2 font-bold ${mode === m ? 'bg-white shadow-soft' : 'text-muted'}`}>
            {m === 'signin' ? t('account.signIn') : t('account.register')}
          </button>
        ))}
      </div>
      {mode === 'register' && (
        <Field id="name" label={t('account.name')} error={errors.name}>
          <input id="name" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" maxLength={100} />
        </Field>
      )}
      <Field id="email" label={t('account.email')} error={errors.email}>
        <input id="email" type="email" dir="ltr" className="input" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
      </Field>
      {mode === 'register' && (
        <Field id="phone" label={t('account.phone')} error={errors.phone} optional>
          <input id="phone" type="tel" dir="ltr" className="input" value={f.phone} placeholder={t('book.phonePh')} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
        </Field>
      )}
      <Field id="password" label={t('account.password')} error={errors.password} hint={mode === 'register' ? t('account.passwordHint') : undefined}>
        <input id="password" type="password" dir="ltr" className="input" value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
      </Field>
      {msg && <p role="alert" className={`mb-4 rounded-2xl p-3 text-sm font-bold ${msg.ok ? 'bg-leaf-soft text-leaf-deep' : 'bg-coral-soft text-coral-deep'}`}>{msg.text}</p>}
      <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
        {busy ? t('common.sending') : mode === 'signin' ? t('account.signIn') : t('account.register')}
      </button>
      {mode === 'signin' && (
        <button type="button" onClick={forgot} className="mt-3 block w-full cursor-pointer text-center text-sm font-bold text-teal-deep">
          {t('account.forgot')}
        </button>
      )}
    </form>
  );
}

function SignedIn() {
  const { t, L, lang } = useLang();
  const { user, profile, authReady, setProfile, services } = useLive();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState(false);
  const [edit, setEdit] = useState(null);

  // An account without a profile (sign-up interrupted): create it now.
  useEffect(() => {
    if (authReady && user && !profile && !isAdminUser(user)) ensureParentProfile(user).then(setProfile).catch(() => {});
  }, [authReady, user, profile, setProfile]);

  useEffect(() => {
    let stop = () => {};
    let active = true;
    watchMyBookings(user.uid, (b) => active && setBookings(b), () => active && setError(true)).then((s) => (active ? (stop = s) : s()));
    return () => {
      active = false;
      stop();
    };
  }, [user.uid]);

  if (isAdminUser(user) || (profile && profile.role !== 'patient')) {
    return (
      <div className="card p-6">
        <p>{t('account.staff')}</p>
        <div className="flex flex-wrap gap-3">
          <Link className="btn btn-primary" to={isAdminUser(user) ? '/secondhomeadmin' : '/secondhomedoctor'}>
            {t(isAdminUser(user) ? 'account.openAdmin' : 'account.openDoctor')}
          </Link>
          <button className="btn btn-ghost" onClick={signOutParent}>{t('account.signOut')}</button>
        </div>
      </div>
    );
  }

  const serviceName = (slug) => L(services[slug]?.name) || L(getService(slug)?.name) || slug;
  const date = (s) => parseYmd(s).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="grid gap-8">
      <div className="card flex flex-wrap items-center gap-4 p-6">
        <div className="min-w-[200px] flex-1">
          <h2 className="m-0 text-2xl">{t('account.hello', { name: profile?.name || user.email })}</h2>
          <p className="m-0 text-muted" dir="ltr">{user.email}{profile?.phone ? ` · ${profile.phone}` : ''}</p>
          <p className="mt-2 mb-0 text-sm font-bold text-teal-deep">✓ {t('account.youAreIn')}</p>
        </div>
        <Link to="/book" className="btn btn-primary btn-sm">{t('account.bookFirst')} <ArrowIcon /></Link>
        <button className="btn btn-ghost btn-sm" onClick={() => setEdit(edit ? null : { name: profile?.name || '', phone: profile?.phone || '' })}>{t('account.details')}</button>
        <button className="btn btn-ghost btn-sm" onClick={signOutParent}>{t('account.signOut')}</button>
        {edit && (
          <form
            className="grid w-full gap-x-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!edit.name.trim() || (edit.phone.trim() && !isValidPkPhone(edit.phone))) return;
              const patch = await updateParent(user.uid, edit).catch(() => null);
              if (patch) {
                setProfile({ ...profile, ...patch });
                setEdit(null);
              }
            }}
          >
            <Field id="ename" label={t('account.name')}>
              <input id="ename" className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={100} />
            </Field>
            <Field id="ephone" label={t('account.phone')} error={edit.phone.trim() && !isValidPkPhone(edit.phone) ? t('common.phoneInvalid') : undefined}>
              <input id="ephone" className="input" dir="ltr" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
            </Field>
            <button className="btn btn-primary mb-[18px]" type="submit">{t('account.save')}</button>
          </form>
        )}
      </div>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 text-2xl">{t('account.myBookings')}</h2>
          <Link to="/book" className="btn btn-primary btn-sm">{t('nav.book')} <ArrowIcon /></Link>
        </div>
        {error && <p className="text-coral-deep">{t('common.sendFailedText')}</p>}
        {!bookings && !error && <p className="text-muted">{t('book.loading')}</p>}
        {bookings?.length === 0 && <p className="card p-6 text-muted">{t('account.noBookings')}</p>}
        <ul className="m-0 grid list-none gap-3 p-0">
          {bookings?.map((b) => (
            <li key={b.id} className="card flex flex-wrap items-start gap-4 p-5">
              <div className="min-w-[200px] flex-1">
                <strong className="block text-lg">{serviceName(b.service)}</strong>
                <span className="block text-muted">{date(b.date)} · <span dir="ltr">{b.time}</span> · {b.doctorName}</span>
                <span className="block text-sm text-muted">{b.childName} · <span dir="ltr">{b.reference}</span>{b.fee > 0 ? ` · ${formatFee(b.fee, lang)}` : ''}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${statusTint[b.status] || ''}`}>{t(`account.status.${b.status}`)}</span>
                <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${statusTint[b.paymentStatus] || ''}`}>{t(`account.payment.${b.paymentStatus}`)}</span>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted">
          {t('account.help')}
          <a className="btn btn-whatsapp btn-sm" href={waLink()} target="_blank" rel="noreferrer"><WhatsAppIcon /> {t('common.whatsapp')}</a>
        </p>
      </div>
    </div>
  );
}

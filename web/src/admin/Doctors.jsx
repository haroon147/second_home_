import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  WEEKDAYS, WEEKDAY_NAMES, createDoctor, doctorTotals, en, getUser, isPkPhone, minutesOf, money, niceDate, saveDoctor,
  scheduleSummary, sendReset, setActive, setOffDates, setPayAccount, todayYmd, watchDoc, watchDoctors, watchServices,
} from './repo';
import { Btn, Card, Empty, Field, Input, Live, Loading, PageHead, Pill, Select, Textarea, Toggle, useLoad, useUi, useWatch } from './ui';

export function DoctorsList({ base }) {
  const state = useWatch((ok, err) => watchDoctors(ok, err), []);
  return (
    <>
      <PageHead title="Doctors" sub="Doctors shown on the website, their services and their weekly timings.">
        <Link to={`${base}/doctors/new`} className="btn btn-sm bg-teal-deep text-white">+ Add doctor</Link>
      </PageHead>
      <Live state={state}>
        {(list) =>
          list.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {list.map((d) => (
                <Link key={d.id} to={`${base}/doctors/${d.id}`} className="block rounded-3xl border border-line/70 bg-white p-5 text-ink no-underline shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="block text-lg">{d.name}</strong>
                      <span className="text-sm text-muted">{d.title || 'No title yet'}</span>
                    </div>
                    {d.active === true ? <Pill className="bg-leaf-soft text-leaf-deep">On</Pill> : <Pill className="bg-coral-soft text-coral-deep">Switched off</Pill>}
                  </div>
                  <p className="mt-3 mb-1 text-sm">🕘 {scheduleSummary(d.schedule)}</p>
                  <p className="m-0 text-sm text-muted">{(d.services || []).length} services · {d.slotMinutes || 60}-minute appointments{(d.offDates || []).length ? ` · ${(d.offDates || []).length} leave days` : ''}</p>
                </Link>
              ))}
            </div>
          ) : (
            <Empty>No doctors yet. Add the first one.</Empty>
          )
        }
      </Live>
    </>
  );
}

export function DoctorRoute({ base }) {
  const { id } = useParams();
  const state = useWatch((ok, err) => (id === 'new' ? (ok(null), () => {}) : watchDoc(`doctors/${id}`, ok, err)), [id]);
  return (
    <>
      <Link to={`${base}/doctors`} className="mb-4 inline-block font-bold">← All doctors</Link>
      <Live state={state}>{(d) => <DoctorEditor key={id} doctor={d} isNew={id === 'new'} base={base} />}</Live>
    </>
  );
}

const defaultSchedule = Object.fromEntries(WEEKDAYS.slice(0, 6).map((d) => [d, { start: '09:00', end: '17:00' }]));

function DoctorEditor({ doctor, isNew, base }) {
  const { attempt, toast } = useUi();
  const navigate = useNavigate();
  const services = useWatch((ok, err) => watchServices(ok, err), []);
  const [f, setF] = useState(() => ({
    name: doctor?.name || '', title: doctor?.title || '', nameUr: doctor?.nameUr || '', titleUr: doctor?.titleUr || '',
    qualifications: (doctor?.qualifications || []).join('\n'), bio: doctor?.bio || '', order: String(doctor?.order ?? 10),
    email: '', password: '', phone: '',
    services: doctor?.services || [], slotMinutes: doctor?.slotMinutes || 60,
    schedule: doctor?.schedule && Object.keys(doctor.schedule).length ? doctor.schedule : isNew ? defaultSchedule : {},
  }));
  const [errors, setErrors] = useState({});
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setDay = (d, v) => setF((x) => {
    const schedule = { ...x.schedule };
    if (v) schedule[d] = v;
    else delete schedule[d];
    return { ...x, schedule };
  });

  if (!isNew && !doctor) return <Empty>This doctor no longer exists.</Empty>;

  const profile = () => ({
    name: f.name.trim(), title: f.title.trim(), bio: f.bio.trim(), nameUr: f.nameUr.trim(), titleUr: f.titleUr.trim(),
    qualifications: f.qualifications.split('\n').map((l) => l.trim()).filter(Boolean),
    services: f.services, slotMinutes: Number(f.slotMinutes), schedule: f.schedule, order: Number(f.order) || 10,
  });

  const save = async () => {
    const e = {};
    if (!f.name.trim()) e.name = 'Required';
    if (isNew && !f.email.includes('@')) e.email = 'Enter an email';
    if (isNew && f.password.length < 6) e.password = 'At least 6 characters';
    if (isNew && f.phone.trim() && !isPkPhone(f.phone)) e.phone = 'Enter a mobile number like 0300 1234567';
    setErrors(e);
    if (Object.keys(e).length) return toast('Please fix the marked fields.', { error: true });
    if (!f.services.length) return toast('Pick at least one service this doctor offers.', { error: true });
    for (const [d, s] of Object.entries(f.schedule)) {
      if (minutesOf(s.end) - minutesOf(s.start) < Number(f.slotMinutes)) {
        return toast(`${WEEKDAY_NAMES[d]}: the end time must be at least one appointment after the start.`, { error: true });
      }
    }
    const ok = await attempt(async () => {
      if (isNew) {
        const id = await createDoctor({ email: f.email, password: f.password, name: f.name.trim(), phone: f.phone.trim(), profile: profile() });
        navigate(`${base}/doctors/${id}`, { replace: true });
      } else {
        await saveDoctor(doctor.id, profile());
      }
    }, isNew ? 'Doctor added. Share the email and password with them.' : 'Saved – the website shows it now');
    return ok;
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
      <div className="grid content-start gap-5">
        <PageHead title={isNew ? 'Add doctor' : f.name || 'Doctor'} sub={isNew ? 'Creates their login for the doctor panel and the app.' : 'Profile, services and timings.'}>
          <Btn onClick={save}>💾 Save</Btn>
        </PageHead>

        <Card title="Profile (shown on the website)">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.name}><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Title" help="e.g. Speech-Language Pathologist"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
            <Field label="Name in Urdu (optional)"><Input dir="rtl" value={f.nameUr} onChange={(e) => set('nameUr', e.target.value)} /></Field>
            <Field label="Title in Urdu (optional)"><Input dir="rtl" value={f.titleUr} onChange={(e) => set('titleUr', e.target.value)} /></Field>
            <Field label="Qualifications" help="One per line" className="sm:col-span-2">
              <Textarea value={f.qualifications} placeholder={'MS Clinical Psychology\nPACP Licence No. 197'} onChange={(e) => set('qualifications', e.target.value)} />
            </Field>
            <Field label="About / experience (optional)" className="sm:col-span-2"><Textarea value={f.bio} onChange={(e) => set('bio', e.target.value)} /></Field>
            <Field label="Order on the website" help="1 = first"><Input type="number" value={f.order} onChange={(e) => set('order', e.target.value)} /></Field>
          </div>
        </Card>

        {isNew && (
          <Card title="Login for the doctor panel and app">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" error={errors.email}><Input type="email" autoComplete="off" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
              <Field label="Starting password" help="They can change it later" error={errors.password}><Input autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} /></Field>
              <Field label="Mobile number (optional)" error={errors.phone}><Input value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
            </div>
          </Card>
        )}

        <Card title="Services this doctor offers">
          <Live state={services}>
            {(list) => (
              <div className="flex flex-wrap gap-2">
                {list.map((s) => {
                  const on = f.services.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set('services', on ? f.services.filter((x) => x !== s.id) : [...f.services, s.id])}
                      className={`cursor-pointer rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition-colors ${on ? 'border-teal bg-teal text-white' : 'border-line bg-white hover:border-teal'} ${s.active === false ? 'opacity-60' : ''}`}
                    >
                      {on ? '✓ ' : ''}{s.icon} {en(s.name) || s.id}{s.active === false ? ' (hidden)' : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </Live>
        </Card>

        <Card title="Weekly timings">
          <Field label="Appointment length" className="mb-4 max-w-60">
            <Select value={String(f.slotMinutes)} onChange={(e) => set('slotMinutes', Number(e.target.value))}
              options={{ 15: '15 minutes', 20: '20 minutes', 30: '30 minutes', 45: '45 minutes', 60: '1 hour', 90: '1½ hours', 120: '2 hours' }} />
          </Field>
          <div className="grid gap-2">
            {WEEKDAYS.map((d) => {
              const s = f.schedule[d];
              return (
                <div key={d} className={`flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2 ${s ? 'bg-teal-soft/60' : 'bg-cream'}`}>
                  <label className="flex w-36 cursor-pointer items-center gap-2 font-bold">
                    <input type="checkbox" className="size-4 accent-teal" checked={!!s} onChange={(e) => setDay(d, e.target.checked ? { start: '09:00', end: '17:00' } : null)} />
                    {WEEKDAY_NAMES[d]}
                  </label>
                  {s ? (
                    <span className="flex items-center gap-2">
                      <input type="time" className="input w-auto py-1.5" value={s.start} onChange={(e) => setDay(d, { ...s, start: e.target.value })} aria-label={`${WEEKDAY_NAMES[d]} start`} />
                      <span>to</span>
                      <input type="time" className="input w-auto py-1.5" value={s.end} onChange={(e) => setDay(d, { ...s, end: e.target.value })} aria-label={`${WEEKDAY_NAMES[d]} end`} />
                    </span>
                  ) : (
                    <span className="text-sm text-muted">Day off</span>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
        <div><Btn onClick={save}>💾 Save</Btn></div>
      </div>

      {!isNew && (
        <div className="grid content-start gap-5">
          <Totals id={doctor.id} />
          <Card title="Leave days"><OffDatesEditor doctor={doctor} /></Card>
          <Card title="Account for online transfers"><PayAccountEditor doctor={doctor} /></Card>
          <AccountActions doctor={doctor} />
        </div>
      )}
    </div>
  );
}

function Totals({ id }) {
  const t = useLoad(() => doctorTotals(id), [id]);
  return (
    <Card title="Totals">
      <Live state={t}>
        {(x) => (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-teal-soft p-4"><strong className="block font-brand text-2xl">{x.bookings}</strong><small className="font-bold text-muted">bookings</small></div>
            <div className="rounded-2xl bg-leaf-soft p-4"><strong className="block font-brand text-2xl">{money(x.revenue)}</strong><small className="font-bold text-muted">paid fees</small></div>
          </div>
        )}
      </Live>
    </Card>
  );
}

/** Days the doctor is away: parents cannot book those days. Used by the admin and by doctors themselves. */
export function OffDatesEditor({ doctor }) {
  const { attempt } = useUi();
  return (
    <DateList
      dates={doctor.offDates}
      label="Leave day"
      addLabel="Add leave day"
      empty="No leave days coming up."
      onSave={(list) => attempt(() => setOffDates(doctor.id, list), 'Saved – parents can no longer book those days')}
      note="Bookings already made on a leave day stay as they are – cancel them from the booking if needed."
    />
  );
}

/** The doctor's own account for "online transfer to the doctor" – shown to parents who choose it. */
export function PayAccountEditor({ doctor, self = false }) {
  const { attempt, toast } = useUi();
  const a = doctor.payAccount || {};
  const [f, setF] = useState({ bankName: a.bankName || '', accountTitle: a.accountTitle || '', accountNumber: a.accountNumber || '', iban: a.iban || '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    if (f.accountNumber.trim() && (!f.bankName.trim() || !f.accountTitle.trim())) {
      return toast('Fill in the bank or wallet name and the account title too.', { error: true });
    }
    return attempt(() => setPayAccount(doctor.id, f), f.accountNumber.trim() ? 'Saved – parents can now pay this account' : 'Saved – transfers to this account are off');
  };
  const who = self ? 'you' : 'this doctor';
  return (
    <div>
      <p className="mt-0 text-sm text-muted">
        Parents who choose “Online transfer to the doctor” send the fee here and upload a screenshot, which {self ? 'you' : 'the doctor'} and the admin check.
        Leave the account number empty to turn this off for {who}.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Bank or wallet" help="e.g. Meezan Bank, JazzCash"><Input maxLength={80} value={f.bankName} onChange={(e) => set('bankName', e.target.value)} /></Field>
        <Field label="Account title"><Input maxLength={100} value={f.accountTitle} onChange={(e) => set('accountTitle', e.target.value)} /></Field>
        <Field label="Account number"><Input maxLength={40} dir="ltr" value={f.accountNumber} onChange={(e) => set('accountNumber', e.target.value)} /></Field>
        <Field label="IBAN (optional)"><Input maxLength={40} dir="ltr" value={f.iban} onChange={(e) => set('iban', e.target.value)} /></Field>
      </div>
      <Btn small className="mt-3" onClick={save}>💾 Save account</Btn>
    </div>
  );
}

/** Upcoming dates as removable chips, with a date picker to add one. onSave(list) saves straight away. */
export function DateList({ dates, label, addLabel, empty, onSave, note }) {
  const [day, setDay] = useState('');
  const today = todayYmd();
  const upcoming = useMemo(() => (dates || []).filter((d) => d >= today).sort(), [dates, today]);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input type="date" className="input w-auto py-2" min={today} value={day} onChange={(e) => setDay(e.target.value)} aria-label={label} />
        <Btn small disabled={!day} onClick={async () => {
          if (await onSave([...upcoming, day])) setDay('');
        }}>{addLabel}</Btn>
      </div>
      {upcoming.length ? (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {upcoming.map((d) => (
            <li key={d} className="flex items-center gap-1 rounded-full bg-coral-soft py-1 ps-3 pe-1 text-sm font-bold text-coral-deep">
              {niceDate(d)}
              <button type="button" aria-label={`Remove ${niceDate(d)}`} className="grid size-6 cursor-pointer place-items-center rounded-full hover:bg-white" onClick={() => onSave(upcoming.filter((x) => x !== d))}>✕</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{empty}</p>
      )}
      {note && <p className="mt-3 mb-0 text-xs text-muted">{note}</p>}
    </div>
  );
}

function AccountActions({ doctor }) {
  const { attempt, confirm } = useUi();
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    getUser(doctor.id).then(setUser, () => setUser(null));
  }, [doctor.id, doctor.active]);
  if (user === undefined) return <Card title="Login"><Loading /></Card>;
  return (
    <Card title="Login">
      <p className="mt-0 text-sm">Email: <strong dir="ltr">{user?.email || '—'}</strong></p>
      <Toggle
        label="Account switched on"
        sub="Off: hidden from the website, cannot book with them, and they lose access."
        checked={doctor.active === true}
        onChange={async (v) => {
          if (!v && !(await confirm({ title: `Switch ${doctor.name} off?`, text: 'Parents can no longer book with them and they cannot sign in to the panel.', yes: 'Switch off', danger: true }))) return;
          await attempt(() => setActive(doctor.id, v), v ? 'Switched on' : 'Switched off');
        }}
      />
      {user?.email && (
        <Btn kind="outline" small className="mt-2" onClick={() => attempt(() => sendReset(user.email), `Password reset email sent to ${user.email}`)}>
          Send password reset email
        </Btn>
      )}
    </Card>
  );
}

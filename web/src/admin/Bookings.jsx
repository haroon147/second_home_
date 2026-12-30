/** Booking lists and the booking page, shared by the admin and doctor panels (same actions as the app). */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  PAYMENT_LABELS, en, history, loadFile, money, niceDate, niceTime, normalPhone, todayYmd, updateBooking, watchBooking,
  watchBookings, watchServices, when,
} from './repo';
import { Btn, Card, Empty, ErrorBox, Live, Loading, PageHead, PaymentPill, Pill, StatusPill, useUi, useWatch } from './ui';

/** { serviceId: 'Speech therapy' } kept up to date. */
export function useServiceNames() {
  const s = useWatch((ok, err) => watchServices(ok, err), []);
  return useMemo(() => Object.fromEntries((s.data || []).map((x) => [x.id, en(x.name) || x.id])), [s.data]);
}

/** A list of bookings (rows link to the booking page). */
export function BookingList({ list, base, showDoctor = true, empty = 'No bookings here.' }) {
  const names = useServiceNames();
  const navigate = useNavigate();
  if (!list.length) return <Empty>{empty}</Empty>;
  const today = todayYmd();
  return (
    <div className="overflow-hidden rounded-3xl border border-line/70 bg-white shadow-soft">
      <ul className="m-0 list-none divide-y divide-line/70 p-0">
        {list.map((b) => (
          <li key={b.id}>
            <button
              type="button"
              onClick={() => navigate(`${base}/bookings/${b.id}`)}
              className="grid w-full cursor-pointer grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 px-4 py-3.5 text-start transition-colors hover:bg-cream sm:grid-cols-[110px_1fr_auto] sm:px-5"
            >
              <span className={`row-span-2 grid w-[72px] place-items-center rounded-2xl px-2 py-2 text-center sm:row-span-1 sm:w-auto ${b.date === today ? 'bg-teal text-white' : 'bg-cream'}`}>
                <strong className="block text-[0.95rem] leading-tight">{niceTime(b.time)}</strong>
                <small className={`block leading-tight ${b.date === today ? 'text-white/85' : 'text-muted'}`}>{b.date === today ? 'Today' : niceDate(b.date).replace(/ \d{4}$/, '')}</small>
              </span>
              <span className="min-w-0">
                <strong className="block truncate">{b.childName} <span className="font-semibold text-muted">· {b.parentName}</span></strong>
                <small className="block truncate text-muted">
                  {names[b.service] || b.service}
                  {showDoctor && ` · ${b.doctorName}`} · {b.mode === 'online' ? 'Online' : 'Clinic'} · {money(b.fee)} · {b.reference}
                </small>
              </span>
              <span className="col-start-2 flex flex-wrap gap-1.5 sm:col-start-3 sm:justify-end">
                <StatusPill status={b.status} />
                <PaymentPill status={b.paymentStatus} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const FILTERS = [
  ['today', 'Today'],
  ['upcoming', 'Upcoming'],
  ['pending', 'Waiting to confirm'],
  ['proofs', 'Proofs to check'],
  ['confirmed', 'Confirmed'],
  ['completed', 'Completed'],
  ['no_show', 'No-show'],
  ['cancelled', 'Cancelled'],
  ['rejected', 'Rejected'],
  ['all', 'Latest 150'],
];

/** Admin: every booking, with filters and search. */
export function AdminBookings({ base }) {
  const [filter, setFilter] = useState('upcoming');
  const [search, setSearch] = useState('');
  const state = useWatch((ok, err) => watchBookings(filter, ok, err), [filter]);
  const q = search.trim().toLowerCase();
  return (
    <>
      <PageHead title="Bookings" sub="Everything updates live as parents book and doctors act." />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`cursor-pointer rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition-colors ${filter === k ? 'border-teal bg-teal text-white' : 'border-line bg-white hover:border-teal'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <input
        className="input mb-4 py-2.5"
        type="search"
        placeholder="Search child, parent, phone, reference or doctor"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <Live state={state}>
        {(list) => {
          const shown = q
            ? list.filter((b) => `${b.childName} ${b.parentName} ${b.phone} ${normalPhone(b.phone)} ${b.reference} ${b.doctorName}`.toLowerCase().includes(q))
            : list;
          return (
            <>
              <p className="mb-2 text-sm font-bold text-muted">{shown.length} booking{shown.length === 1 ? '' : 's'}</p>
              <BookingList list={shown} base={base} />
            </>
          );
        }}
      </Live>
    </>
  );
}

/** /…/bookings/:id */
export function BookingPage({ me, base }) {
  const { id } = useParams();
  const state = useWatch((ok, err) => watchBooking(id, ok, err), [id]);
  return (
    <>
      <Link to={me.role === 'admin' ? `${base}/bookings` : base} className="mb-4 inline-block font-bold">← Back</Link>
      <Live state={state}>{(b) => (b ? <BookingDetail b={b} me={me} base={base} /> : <ErrorBox error={new Error('This booking no longer exists.')} />)}</Live>
    </>
  );
}

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 border-b border-line/60 py-2.5 last:border-0">
      <dt className="text-sm font-bold text-muted">{label}</dt>
      <dd className="m-0 font-semibold">{children}</dd>
    </div>
  );
}

const waNumber = (phone) => {
  const d = normalPhone(phone);
  return d.startsWith('0') ? '92' + d.slice(1) : d;
};

function BookingDetail({ b, me, base }) {
  const names = useServiceNames();
  const { attempt, confirm, askText } = useUi();
  const canEdit = me.role === 'admin' || b.doctorId === me.id;
  const bank = b.paymentMethod === 'bank';
  const paid = b.paymentStatus === 'verified';

  const set = async (patch, ask, done) => {
    if (ask && !(await confirm({ title: ask, yes: 'Yes', danger: ['rejected', 'cancelled', 'no_show'].includes(patch.status) }))) return;
    await attempt(() => updateBooking(b, patch), done);
  };

  const actions = [];
  const add = (label, kind, fn) => actions.push(<Btn key={label} kind={kind} onClick={fn} className="w-full justify-start sm:w-auto">{label}</Btn>);
  if (b.status === 'pending') {
    if (bank && b.paymentStatus === 'submitted') {
      add('✓ Payment received – confirm booking', 'good', () => set({ status: 'confirmed', paymentStatus: 'verified' }, null, 'Payment verified and booking confirmed'));
      add('Proof is wrong – reject', 'outlineDanger', () => set({ status: 'rejected', paymentStatus: 'rejected' }, 'Reject this payment proof?', 'Booking rejected and time freed'));
    } else {
      add('✓ Confirm booking', 'primary', () => set({ status: 'confirmed' }, null, 'Booking confirmed'));
      add('Decline booking', 'outlineDanger', () => set({ status: 'rejected' }, 'Decline this booking?', 'Booking declined and time freed'));
    }
  } else if (b.status === 'confirmed') {
    if (!paid) add('💵 Fee received at clinic', 'good', () => set({ paymentStatus: 'verified' }, null, 'Marked as paid'));
    add('✓ Session done', 'primary', () => set({ status: 'completed' }, null, 'Marked as completed'));
    add('Did not come (no-show)', 'outline', () => set({ status: 'no_show' }, 'Mark as no-show?', 'Marked as no-show'));
    add('Cancel booking', 'outlineDanger', () => set({ status: 'cancelled' }, 'Cancel this booking?', 'Cancelled and time freed'));
  } else if (b.status === 'completed' || b.status === 'no_show') {
    if (!paid) add('💵 Fee received', 'good', () => set({ paymentStatus: 'verified' }, null, 'Marked as paid'));
    if (b.status === 'no_show') add('They came after all – completed', 'outline', () => set({ status: 'completed' }, null, 'Marked as completed'));
  }
  if (paid && b.status !== 'cancelled' && b.status !== 'rejected') {
    add('Undo “paid”', 'ghost', () => set({ paymentStatus: bank ? 'submitted' : 'unpaid' }, 'Undo “paid”?', 'Payment set back'));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
      <div className="grid content-start gap-5">
        <Card>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="m-0 text-sm font-bold text-muted">Booking {b.reference}</p>
              <h1 className="m-0 text-[1.7rem]">{b.childName}</h1>
              <p className="m-0 text-muted">{names[b.service] || b.service} · {b.doctorName}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <StatusPill status={b.status} />
              <PaymentPill status={b.paymentStatus} />
            </div>
          </div>
          <dl className="m-0">
            <Row label="When">{niceDate(b.date)} · {niceTime(b.time)}</Row>
            <Row label="Where">{b.mode === 'online' ? '💻 Online video' : '🏠 At the clinic'}</Row>
            <Row label="Child">{b.childName} · {b.childAge}</Row>
            <Row label="Parent">{b.parentName}{b.patientUid ? <Pill className="ms-2 bg-teal-soft text-teal-deep">has an account</Pill> : null}</Row>
            <Row label="Phone"><span dir="ltr">{b.phone}</span> · confirm by {b.confirmVia === 'sms' ? 'SMS' : 'WhatsApp'}</Row>
            <Row label="Fee">{money(b.fee)} · {bank ? 'bank transfer' : 'pay at clinic'}</Row>
            {b.notes && <Row label="Parent’s note"><span className="whitespace-pre-line">{b.notes}</span></Row>}
            <Row label="Booked">{when(b.createdAt)}{b.source ? ` · ${b.source}` : ''}</Row>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="btn btn-sm border-line bg-white text-ink" href={`tel:${b.phone}`}>📞 Call</a>
            <a className="btn btn-sm btn-whatsapp" target="_blank" rel="noreferrer"
              href={`https://wa.me/${waNumber(b.phone)}?text=${encodeURIComponent(`Assalam o Alaikum ${b.parentName}, this is Second Home about ${b.childName}'s appointment on ${niceDate(b.date)} at ${niceTime(b.time)} (ref ${b.reference}).`)}`}>
              WhatsApp
            </a>
          </div>
        </Card>

        {canEdit && (
          <Card title="Actions">
            {actions.length ? <div className="flex flex-wrap gap-2">{actions}</div> : <p className="m-0 text-muted">This booking is closed.</p>}
          </Card>
        )}

        <Card
          title="Staff note"
          actions={canEdit && (
            <Btn small kind="outline" onClick={async () => {
              const v = await askText({ title: 'Staff note', initial: b.staffNote || '', hint: 'Only staff can see this', lines: 6, yes: 'Save' });
              if (v !== null) await attempt(() => updateBooking(b, { staffNote: v }), 'Note saved');
            }}>
              {b.staffNote ? 'Edit' : 'Add note'}
            </Btn>
          )}
        >
          <p className={`m-0 whitespace-pre-line ${b.staffNote ? '' : 'text-muted'}`}>{b.staffNote || 'No note yet.'}</p>
        </Card>
      </div>

      <div className="grid content-start gap-5">
        {bank && (
          <Card title="Payment proof">
            {b.paymentProofPath ? <StoredFile path={b.paymentProofPath} /> : <p className="m-0 text-muted">No proof was uploaded.</p>}
            <p className="mt-3 mb-0 text-sm text-muted">Status: {PAYMENT_LABELS[b.paymentStatus] || b.paymentStatus}</p>
          </Card>
        )}
        <History b={b} base={base} />
      </div>
    </div>
  );
}

/** Is this a returning family? Every booking made with the same phone number. */
function History({ b, base }) {
  const [state, setState] = useState({});
  useEffect(() => {
    let alive = true;
    history(b.phone).then((list) => alive && setState({ list }), (error) => alive && setState({ error }));
    return () => {
      alive = false;
    };
  }, [b.phone]);
  const others = (state.list || []).filter((x) => x.id !== b.id);
  return (
    <Card title="Patient history">
      {state.error ? (
        <ErrorBox error={state.error} />
      ) : !state.list ? (
        <Loading />
      ) : others.length === 0 ? (
        <p className="m-0 rounded-2xl bg-sun-soft px-4 py-3 font-bold">✨ New patient – first booking with this number.</p>
      ) : (
        <>
          <p className="mt-0 rounded-2xl bg-teal-soft px-4 py-3 font-bold text-teal-deep">
            🔁 Returning patient – {others.length} earlier booking{others.length === 1 ? '' : 's'}
          </p>
          <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
            {others.map((o) => (
              <li key={o.id}>
                <Link to={`${base}/bookings/${o.id}`} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-ink no-underline hover:bg-cream">
                  <span>
                    <strong className="block text-sm">{niceDate(o.date)} · {niceTime(o.time)}</strong>
                    <small className="text-muted">{o.childName} · {o.doctorName}{o.staffNote ? ` · Note: ${o.staffNote}` : ''}</small>
                  </span>
                  <StatusPill status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

/** A file saved by the website (image or PDF), loaded from Firestore. */
export function StoredFile({ path }) {
  const [state, setState] = useState({});
  useEffect(() => {
    let alive = true;
    let url;
    loadFile(path).then(
      (f) => {
        url = f.url;
        if (alive) setState(f);
        else URL.revokeObjectURL(url);
      },
      (error) => alive && setState({ error }),
    );
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  if (state.error) return <ErrorBox error={state.error} />;
  if (!state.url) return <Loading text="Opening file…" />;
  const isImage = String(state.meta.type).startsWith('image/');
  return (
    <div>
      {isImage ? (
        <a href={state.url} target="_blank" rel="noreferrer">
          <img src={state.url} alt={state.meta.name || 'Uploaded file'} className="max-h-[420px] w-full rounded-2xl border border-line bg-cream object-contain" />
        </a>
      ) : (
        <p className="m-0 rounded-2xl bg-cream px-4 py-6 text-center">📄 {state.meta.name || 'Document'} ({Math.round((state.meta.size || 0) / 1024)} KB)</p>
      )}
      <div className="mt-2 flex gap-2">
        <a className="btn btn-sm border-line bg-white text-ink" href={state.url} target="_blank" rel="noreferrer">Open</a>
        <a className="btn btn-sm border-line bg-white text-ink" href={state.url} download={state.meta.name || 'file'}>Download</a>
      </div>
    </div>
  );
}

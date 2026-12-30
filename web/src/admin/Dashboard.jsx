import { Link } from 'react-router-dom';
import { doctorTotals, earnings, money, niceDate, scheduleSummary, stats, todayYmd, watchBookings, watchDoctors, watchPaid } from './repo';
import { BookingList } from './Bookings';
import { EarningsTiles, useEarnings } from './Wallet';
import { Btn, Card, Empty, Live, PageHead, useLoad, useWatch } from './ui';

function Tile({ label, value, icon, tone, to }) {
  const body = (
    <>
      <span className={`mb-3 grid size-11 place-items-center rounded-2xl text-xl ${tone}`}>{icon}</span>
      <strong className="block font-brand text-[1.7rem] leading-tight">{value}</strong>
      <span className="text-sm font-bold text-muted">{label}</span>
    </>
  );
  const cls = 'block rounded-3xl border border-line/70 bg-white p-5 text-ink no-underline shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift';
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

function DoctorRow({ d, base, e }) {
  const totals = useLoad(() => doctorTotals(d.id), [d.id]);
  return (
    <li>
      <Link to={`${base}/doctors/${d.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-3 py-3 text-ink no-underline hover:bg-cream">
        <span className="min-w-0 flex-1">
          <strong className="block">{d.name} {d.active !== true && <small className="font-bold text-coral-deep">· switched off</small>}</strong>
          <small className="block truncate text-muted">{scheduleSummary(d.schedule)}</small>
        </span>
        <span className="text-end text-sm">
          {totals.data ? (
            <>
              <strong className="block">{totals.data.bookings} booking{totals.data.bookings === 1 ? '' : 's'}</strong>
              <small className="block text-leaf-deep">{money(totals.data.revenue)} paid in total</small>
              {e && <small className="block text-muted">week {money(e.week.sum)} · month {money(e.month.sum)}</small>}
            </>
          ) : (
            <small className="text-muted">…</small>
          )}
        </span>
      </Link>
    </li>
  );
}

/** Live revenue: today, this week, this month, all time. */
function RevenueStrip({ base }) {
  const { state, e } = useEarnings(null);
  return (
    <section aria-label="Revenue">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="m-0 text-xl">Revenue</h2>
        <Link to={`${base}/revenue`} className="text-sm font-bold">See payments and split by doctor →</Link>
      </div>
      <Live state={state}>{() => <EarningsTiles e={e} />}</Live>
    </section>
  );
}

export default function Dashboard({ base }) {
  const s = useLoad(() => stats(), []);
  const doctors = useWatch((ok, err) => watchDoctors(ok, err), []);
  const today = useWatch((ok, err) => watchBookings('today', ok, err), []);
  const paidAll = useWatch((ok, err) => watchPaid(null, ok, err), []);
  return (
    <>
      <PageHead title="Dashboard" sub={`Today is ${niceDate(todayYmd())}`}>
        <Btn kind="outline" small onClick={() => s.reload()}>↻ Refresh numbers</Btn>
      </PageHead>
      <RevenueStrip base={base} />
      <h2 className="mt-7 mb-3 text-xl">Bookings and people</h2>
      <Live state={s}>
        {(x) => (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
              <Tile label="Registered parents" value={x.patients} icon="👪" tone="bg-lavender-soft" to={`${base}/parents`} />
              <Tile label="Total bookings" value={x.bookings} icon="🗂️" tone="bg-teal-soft" to={`${base}/bookings`} />
              <Tile label="Today" value={x.today} icon="📍" tone="bg-teal-soft" to={`${base}/bookings`} />
              <Tile label="Waiting to confirm" value={x.pending} icon="⏳" tone="bg-sun-soft" to={`${base}/bookings`} />
              <Tile label="Payment proofs to check" value={x.proofs} icon="🧾" tone="bg-lavender-soft" to={`${base}/bookings`} />
              <Tile label="New concession requests" value={x.newConcessions} icon="🤝" tone="bg-coral-soft" to={`${base}/concessions`} />
            </div>
          </>
        )}
      </Live>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <div>
          <h2 className="mb-3 text-xl">Today’s appointments</h2>
          <Live state={today}>{(list) => <BookingList list={list} base={base} empty="No appointments today." />}</Live>
        </div>
        <Card title="By doctor" actions={<Link to={`${base}/doctors`} className="text-sm font-bold">Manage</Link>}>
          <Live state={doctors}>
            {(list) =>
              list.length ? (
                <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">{list.map((d) => <DoctorRow key={d.id} d={d} base={base} e={paidAll.data ? earnings(paidAll.data.filter((b) => b.doctorId === d.id)) : null} />)}</ul>
              ) : (
                <Empty>No doctors yet. Add them under Doctors.</Empty>
              )
            }
          </Live>
        </Card>
      </div>
    </>
  );
}

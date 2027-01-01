/** /secondhomedoctor — a doctor's own bookings, leave days and password (same as the doctor part of the app). */
import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Shell from './Shell';
import { niceDate, scheduleSummary, todayYmd, watchDoc, watchDoctorPast, watchDoctorUpcoming } from './repo';
import { BookingList, BookingPage } from './Bookings';
import { OffDatesEditor, PayAccountEditor } from './Doctors';
import { PasswordCard } from './MyAccount';
import Wallet from './Wallet';
import { Card, CountBadge, Live, PageHead, useWatch } from './ui';

const DOCTOR_BASE = '/secondhomedoctor';

export default function DoctorPanel() {
  const base = DOCTOR_BASE;
  const nav = (me) => [
    [base, 'My bookings', '🗓️', <CountBadge key="r" subscribe={(ok, err) => watchDoctorUpcoming(me.id, (l) => ok(l.filter((b) => b.status === 'pending').length), err)} />],
    [`${base}/wallet`, 'My wallet', '💰'],
    [`${base}/profile`, 'Timings, leave and account', '🕘'],
    [`${base}/me`, 'My password', '⚙️'],
  ];
  return (
    <Shell role="doctor" base={base} nav={nav}>
      {(me) => (
        <Routes>
          <Route index element={<DoctorHome me={me} base={base} />} />
          <Route path="bookings/:id" element={<BookingPage me={me} base={base} />} />
          <Route path="wallet" element={<Wallet doctorId={me.id} base={base} title="My wallet" sub="Payments received for your sessions." />} />
          <Route path="profile" element={<DoctorProfile me={me} />} />
          <Route path="me" element={<><PageHead title="My password" sub={me.email} /><PasswordCard /></>} />
          <Route path="*" element={<Navigate to={base} replace />} />
        </Routes>
      )}
    </Shell>
  );
}

function DoctorHome({ me, base }) {
  const [tab, setTab] = useState('today');
  const upcoming = useWatch((ok, err) => watchDoctorUpcoming(me.id, ok, err), [me.id]);
  const today = todayYmd();
  const list = upcoming.data || [];
  const lists = {
    today: list.filter((b) => b.date === today && !['cancelled', 'rejected'].includes(b.status)),
    requests: list.filter((b) => b.status === 'pending'),
    upcoming: list.filter((b) => !['cancelled', 'rejected'].includes(b.status)),
  };
  const tabs = [
    ['today', 'Today', lists.today.length],
    ['requests', 'Requests', lists.requests.length],
    ['upcoming', 'Upcoming', lists.upcoming.length],
    ['past', 'Past', null],
  ];
  return (
    <>
      <PageHead title={`Hello, ${me.name}`} sub={`Today is ${niceDate(today)}. New requests appear here straight away.`} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {tabs.map(([k, label, n]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`flex cursor-pointer items-center gap-2 rounded-full border-2 px-4 py-1.5 font-bold transition-colors ${tab === k ? 'border-teal bg-teal text-white' : 'border-line bg-white hover:border-teal'}`}
          >
            {label}
            {n !== null && upcoming.data && <span className={`rounded-full px-2 text-xs ${tab === k ? 'bg-white/25' : k === 'requests' && n ? 'bg-coral text-white' : 'bg-cream'}`}>{n}</span>}
          </button>
        ))}
      </div>
      {tab === 'past' ? (
        <Past me={me} base={base} />
      ) : (
        <Live state={upcoming}>
          {() => (
            <BookingList
              list={lists[tab]}
              base={base}
              showDoctor={false}
              empty={{ today: 'No appointments today.', requests: 'No requests waiting. 🎉', upcoming: 'No upcoming appointments.' }[tab]}
            />
          )}
        </Live>
      )}
    </>
  );
}

function Past({ me, base }) {
  const state = useWatch((ok, err) => watchDoctorPast(me.id, ok, err), [me.id]);
  return <Live state={state}>{(list) => <BookingList list={list} base={base} showDoctor={false} empty="No past bookings yet." />}</Live>;
}

function DoctorProfile({ me }) {
  const state = useWatch((ok, err) => watchDoc(`doctors/${me.id}`, ok, err), [me.id]);
  return (
    <>
      <PageHead title="Timings, leave and account" />
      <Live state={state}>
        {(d) =>
          d ? (
            <div className="grid gap-5 lg:grid-cols-2">
              <Card title="My weekly timings">
                <p className="mt-0">🕘 {scheduleSummary(d.schedule)}</p>
                <p className="mb-0 text-sm text-muted">{d.slotMinutes || 60}-minute appointments. To change your timings or services, please ask the clinic admin.</p>
              </Card>
              <Card title="My leave days">
                <p className="mt-0 text-sm text-muted">Parents cannot book you on these days.</p>
                <OffDatesEditor doctor={d} />
              </Card>
              <Card title="My account for online transfers" className="lg:col-span-2">
                <PayAccountEditor doctor={d} self />
              </Card>
            </div>
          ) : (
            <Card>Your doctor profile was not found. Please contact the clinic admin.</Card>
          )
        }
      </Live>
    </>
  );
}

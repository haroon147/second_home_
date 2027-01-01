/** /secondhomeadmin — everything the admin can do in the staff app, on the web. */
import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Shell from './Shell';
import { clinicExists, importContent, watchBookings } from './repo';
import { CountBadge, useUi } from './ui';
import Dashboard from './Dashboard';
import { AdminBookings, BookingPage } from './Bookings';
import { DoctorRoute, DoctorsList } from './Doctors';
import { ServiceRoute, ServicesList } from './Services';
import { ContentEditor, ContentList } from './Content';
import Clinic from './Clinic';
import { Concession, Concessions, DoctorAccounts, Parent, Parents } from './People';
import MyAccount from './MyAccount';
import Wallet from './Wallet';

const ADMIN_BASE = '/secondhomeadmin';

export default function AdminPanel() {
  return <AdminShell />;
}

function AdminShell() {
  const base = ADMIN_BASE;
  const nav = [
    [base, 'Dashboard', '📊'],
    [`${base}/revenue`, 'Revenue', '💰'],
    [`${base}/bookings`, 'Bookings', '🗓️', <CountBadge key="b" subscribe={(ok, err) => watchBookings('pending', (l) => ok(l.length), err)} />],
    [`${base}/doctors`, 'Doctors', '👩‍⚕️'],
    [`${base}/services`, 'Services and fees', '💳'],
    [`${base}/content/articles`, 'Website content', '📝'],
    [`${base}/clinic`, 'Clinic and payments', '🏥'],
    [`${base}/parents`, 'Registered parents', '👪'],
    [`${base}/accounts`, 'Doctor accounts', '🔑'],
    [`${base}/concessions`, 'Concession requests', '🤝'],
    [`${base}/me`, 'My account', '⚙️'],
  ];
  return (
    <Shell role="admin" base={base} nav={nav}>
      {(me) => (
        <>
          <FirstRun />
          <Routes>
            <Route index element={<Dashboard base={base} />} />
            <Route path="revenue" element={<Wallet base={base} title="Revenue" sub="Fees received today, this week, this month and in total – for the whole clinic and per doctor." />} />
            <Route path="bookings" element={<AdminBookings base={base} />} />
            <Route path="bookings/:id" element={<BookingPage me={me} base={base} />} />
            <Route path="doctors" element={<DoctorsList base={base} />} />
            <Route path="doctors/:id" element={<DoctorRoute base={base} />} />
            <Route path="services" element={<ServicesList base={base} />} />
            <Route path="services/:id" element={<ServiceRoute base={base} />} />
            <Route path="content" element={<Navigate to={`${base}/content/articles`} replace />} />
            <Route path="content/:kind" element={<ContentList base={base} />} />
            <Route path="content/:kind/:id" element={<ContentEditor base={base} />} />
            <Route path="clinic" element={<Clinic base={base} />} />
            <Route path="parents" element={<Parents base={base} />} />
            <Route path="parents/:id" element={<Parent base={base} />} />
            <Route path="accounts" element={<DoctorAccounts base={base} />} />
            <Route path="concessions" element={<Concessions base={base} />} />
            <Route path="concessions/:id" element={<Concession base={base} />} />
            <Route path="me" element={<MyAccount me={me} />} />
            <Route path="*" element={<Navigate to={base} replace />} />
          </Routes>
        </>
      )}
    </Shell>
  );
}

/** Same as the app: on the admin's first sign-in, copy the website's built-in content into the database. */
function FirstRun() {
  const { attempt, toast } = useUi();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    clinicExists()
      .then(async (exists) => {
        if (exists) return;
        let added = 0;
        if (await attempt(async () => (added = await importContent()))) toast(`Website content copied into the database (${added} items). You can now edit it here.`);
      })
      .catch(() => {});
  }, [attempt, toast]);
  return null;
}

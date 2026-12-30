/** Registered parents, doctor accounts and concession requests. */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  REASONS, decideConcession, en, normalPhone, setActive, watchConcessions, watchDoc, watchDoctors, watchPatientBookings,
  watchServices, watchUsers, when,
} from './repo';
import { BookingList, StoredFile } from './Bookings';
import { Btn, Card, Empty, Live, PageHead, Pill, Toggle, useUi, useWatch } from './ui';

export function Parents({ base }) {
  const state = useWatch((ok, err) => watchUsers('patient', ok, err), []);
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  return (
    <>
      <PageHead title="Registered parents" sub="Families who made an account on the website." />
      <input className="input mb-4 py-2.5" type="search" placeholder="Search name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Live state={state}>
        {(list) => {
          const shown = q ? list.filter((u) => `${u.name} ${u.email} ${u.phone} ${normalPhone(u.phone)}`.toLowerCase().includes(q)) : list;
          return shown.length ? (
            <>
              <p className="mb-2 text-sm font-bold text-muted">{shown.length} of {list.length}</p>
              <div className="overflow-hidden rounded-3xl border border-line/70 bg-white shadow-soft">
                <ul className="m-0 list-none divide-y divide-line/70 p-0">
                  {shown.map((u) => (
                    <li key={u.id}>
                      <Link to={`${base}/parents/${u.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-ink no-underline hover:bg-cream">
                        <span className="min-w-0 flex-1">
                          <strong className="block">{u.name || '—'}</strong>
                          <small className="text-muted" dir="ltr">{u.email}{u.phone ? ` · ${u.phone}` : ''}</small>
                        </span>
                        <small className="text-muted">Joined {when(u.createdAt)}</small>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <Empty>{list.length ? 'No match.' : 'No parent accounts yet.'}</Empty>
          );
        }}
      </Live>
    </>
  );
}

export function Parent({ base }) {
  const { id } = useParams();
  const user = useWatch((ok, err) => watchDoc(`users/${id}`, ok, err), [id]);
  const bookings = useWatch((ok, err) => watchPatientBookings(id, ok, err), [id]);
  return (
    <>
      <Link to={`${base}/parents`} className="mb-4 inline-block font-bold">← Registered parents</Link>
      <Live state={user}>
        {(u) => (
          <Card className="mb-5">
            <h1 className="m-0 text-2xl">{u?.name || 'Parent'}</h1>
            <p className="m-0 text-muted" dir="ltr">{u?.email}{u?.phone ? ` · ${u.phone}` : ''}</p>
            <p className="mb-0 text-sm text-muted">Joined {when(u?.createdAt)}</p>
          </Card>
        )}
      </Live>
      <h2 className="mb-3 text-xl">Bookings made from this account</h2>
      <Live state={bookings}>{(list) => <BookingList list={list} base={base} empty="No bookings from this account yet." />}</Live>
    </>
  );
}

export function DoctorAccounts({ base }) {
  const { attempt, confirm } = useUi();
  const state = useWatch((ok, err) => watchDoctors(ok, err), []);
  return (
    <>
      <PageHead title="Doctor accounts" sub="Who can sign in to the doctor panel and the app." />
      <Card className="mb-5">
        <strong className="block">Clinic admin</strong>
        <p className="m-0 text-muted"><span dir="ltr">admin@secondhome.com</span> · the one admin account. Change its password under My account.</p>
      </Card>
      <Live state={state}>
        {(list) =>
          list.length ? (
            <div className="grid gap-3">
              {list.map((d) => (
                <Card key={d.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link to={`${base}/doctors/${d.id}`} className="font-bold text-ink no-underline hover:text-teal-deep">{d.name} <small className="font-semibold text-muted">· {d.title}</small></Link>
                    <div className="min-w-64">
                      <Toggle
                        label={d.active === true ? 'Can sign in' : 'Switched off'}
                        checked={d.active === true}
                        onChange={async (v) => {
                          if (!v && !(await confirm({ title: `Switch ${d.name} off?`, text: 'They cannot sign in and parents cannot book with them.', yes: 'Switch off', danger: true }))) return;
                          await attempt(() => setActive(d.id, v), v ? 'Switched on' : 'Switched off');
                        }}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Empty>No doctors yet.</Empty>
          )
        }
      </Live>
    </>
  );
}

const concessionPill = (s) =>
  s === 'approved' ? <Pill className="bg-leaf-soft text-leaf-deep">Approved</Pill> : s === 'declined' ? <Pill className="bg-coral-soft text-coral-deep">Declined</Pill> : <Pill className="bg-sun-soft text-[#8a5a00]">New</Pill>;

export function Concessions({ base }) {
  const state = useWatch((ok, err) => watchConcessions(ok, err), []);
  const services = useWatch((ok, err) => watchServices(ok, err), []);
  const names = Object.fromEntries((services.data || []).map((s) => [s.id, en(s.name) || s.id]));
  return (
    <>
      <PageHead title="Concession requests" sub="Private: only the admin can see these." />
      <Live state={state}>
        {(list) =>
          list.length ? (
            <div className="overflow-hidden rounded-3xl border border-line/70 bg-white shadow-soft">
              <ul className="m-0 list-none divide-y divide-line/70 p-0">
                {list.map((c) => (
                  <li key={c.id}>
                    <Link to={`${base}/concessions/${c.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-ink no-underline hover:bg-cream">
                      <span className="min-w-0 flex-1">
                        <strong className="block">{c.childName} <span className="font-semibold text-muted">· {c.parentName}</span></strong>
                        <small className="text-muted">{names[c.service] || c.service} · {REASONS[c.reasonType] || c.reasonType} · {when(c.createdAt)}</small>
                      </span>
                      {concessionPill(c.status)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Empty>No concession requests yet.</Empty>
          )
        }
      </Live>
    </>
  );
}

export function Concession({ base }) {
  const { id } = useParams();
  const { attempt, askText } = useUi();
  const state = useWatch((ok, err) => watchDoc(`concessions/${id}`, ok, err), [id]);
  const services = useWatch((ok, err) => watchServices(ok, err), []);
  const names = Object.fromEntries((services.data || []).map((s) => [s.id, en(s.name) || s.id]));
  const decide = async (status) => {
    const note = await askText({
      title: status === 'approved' ? 'Approve this request' : 'Decline this request',
      text: status === 'approved' ? 'What was agreed? (e.g. 50% off for 3 months). Only you see this note.' : 'Why? Only you see this note.',
      lines: 4, yes: status === 'approved' ? 'Approve' : 'Decline',
    });
    if (note === null) return;
    await attempt(() => decideConcession(id, status, note), status === 'approved' ? 'Approved. Let the family know by phone or WhatsApp.' : 'Declined');
  };
  return (
    <>
      <Link to={`${base}/concessions`} className="mb-4 inline-block font-bold">← Concession requests</Link>
      <Live state={state}>
        {(c) =>
          c ? (
            <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] [&>*]:min-w-0">
              <Card>
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <h1 className="m-0 text-2xl">{c.childName}</h1>
                  {concessionPill(c.status)}
                </div>
                <dl className="m-0 grid grid-cols-[130px_1fr] gap-y-2.5 [&>dt]:text-sm [&>dt]:font-bold [&>dt]:text-muted [&>dd]:m-0 [&>dd]:font-semibold">
                  <dt>Child’s age</dt><dd>{c.childAge}</dd>
                  <dt>Parent</dt><dd>{c.parentName}</dd>
                  <dt>Phone</dt><dd dir="ltr">{c.phone}</dd>
                  <dt>Service</dt><dd>{names[c.service] || c.service}</dd>
                  <dt>Reason</dt><dd>{REASONS[c.reasonType] || c.reasonType}</dd>
                  {c.reason && (<><dt>Details</dt><dd className="whitespace-pre-line">{c.reason}</dd></>)}
                  <dt>Sent</dt><dd>{when(c.createdAt)}</dd>
                  {c.reviewNote && (<><dt>Your note</dt><dd className="whitespace-pre-line">{c.reviewNote}</dd></>)}
                </dl>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Btn kind="good" onClick={() => decide('approved')}>✓ Approve</Btn>
                  <Btn kind="outlineDanger" onClick={() => decide('declined')}>Decline</Btn>
                  <a className="btn btn-sm btn-whatsapp" target="_blank" rel="noreferrer" href={`https://wa.me/${normalPhone(c.phone).replace(/^0/, '92')}`}>WhatsApp</a>
                </div>
              </Card>
              <Card title="Document">{c.documentPath ? <StoredFile path={c.documentPath} /> : <p className="m-0 text-muted">No document was attached.</p>}</Card>
            </div>
          ) : (
            <Empty>This request no longer exists.</Empty>
          )
        }
      </Live>
    </>
  );
}

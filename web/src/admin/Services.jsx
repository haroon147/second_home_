/** Services with their fees (fees affect new bookings only). */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteContent, docExists, en, money, openBookingsFor, saveDoc, slugOf, watchDoc, watchServices } from './repo';
import { DocForm, serviceTextSpecs } from './Content';
import { Btn, Card, Empty, Field, Input, Live, PageHead, Pill, Toggle, useUi, useWatch } from './ui';

export function ServicesList({ base }) {
  const state = useWatch((ok, err) => watchServices(ok, err), []);
  return (
    <>
      <PageHead title="Services and fees" sub="Fees show on the website straight away. Bookings already made keep the fee they were booked at.">
        <Link to={`${base}/services/new`} className="btn btn-sm bg-teal-deep text-white">+ New service</Link>
      </PageHead>
      <Live state={state}>
        {(list) =>
          list.length ? (
            <div className="overflow-hidden rounded-3xl border border-line/70 bg-white shadow-soft">
              <table className="w-full border-collapse text-start">
                <thead className="bg-cream text-sm">
                  <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start">
                    <th>Service</th><th>Fee</th><th className="max-sm:hidden">Online</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s) => (
                    <tr key={s.id} className="border-t border-line/70 hover:bg-cream [&>td]:px-4 [&>td]:py-3">
                      <td>
                        <Link to={`${base}/services/${s.id}`} className="font-bold text-ink no-underline hover:text-teal-deep">
                          <span className="me-2">{s.icon || '•'}</span>{en(s.name) || s.id}
                        </Link>
                      </td>
                      <td>{s.fee > 0 ? <>{money(s.fee)} <small className="text-muted">{en(s.unit)}</small></> : <span className="font-bold text-coral-deep">⚠ Fee not set</span>}</td>
                      <td className="max-sm:hidden">{s.online ? 'Yes' : '—'}</td>
                      <td>{s.active === false ? <Pill className="bg-cream text-muted">Hidden</Pill> : <Pill className="bg-leaf-soft text-leaf-deep">Bookable</Pill>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No services yet.</Empty>
          )
        }
      </Live>
    </>
  );
}

export function ServiceRoute({ base }) {
  const { id } = useParams();
  const isNew = id === 'new';
  const state = useWatch((ok, err) => (isNew ? (ok(null), () => {}) : watchDoc(`services/${id}`, ok, err)), [id]);
  return (
    <>
      <Link to={`${base}/services`} className="mb-4 inline-block font-bold">← Services and fees</Link>
      <Live state={state}>{(s) => (!isNew && !s ? <Empty>This service no longer exists.</Empty> : <ServiceEditor key={id} s={s} base={base} />)}</Live>
    </>
  );
}

function ServiceEditor({ s, base }) {
  const { attempt, confirm, toast } = useUi();
  const navigate = useNavigate();
  const [f, setF] = useState(() => ({
    slug: '', nameEn: en(s?.name), nameUr: s?.name?.ur || '', fee: s ? String(Math.round(s.fee || 0)) : '',
    unitEn: s?.unit?.en ?? (typeof s?.unit === 'string' ? s.unit : 'per session'), unitUr: s?.unit?.ur ?? 'فی سیشن',
    icon: s?.icon || '✨', order: String(s?.order ?? 50), active: s ? s.active !== false : true, online: s?.online === true,
  }));
  const [errors, setErrors] = useState({});
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    const e = {};
    if (!s && !slugOf(f.slug)) e.slug = 'Required';
    if (!f.nameEn.trim()) e.nameEn = 'Required';
    if (!(Number(f.fee) >= 0) || f.fee === '') e.fee = 'Enter a number';
    setErrors(e);
    if (Object.keys(e).length) return toast('Please fix the marked fields.', { error: true });
    const id = s?.id || slugOf(f.slug);
    if (!s && (await docExists('services', id))) return toast('A service with this id already exists.', { error: true });
    const ok = await attempt(() => saveDoc('services', id, {
      name: { en: f.nameEn.trim(), ur: f.nameUr.trim() }, unit: { en: f.unitEn.trim(), ur: f.unitUr.trim() },
      fee: Number(f.fee), icon: f.icon.trim(), order: Number(f.order) || 50, active: f.active, online: f.online,
    }), 'Saved');
    if (ok) navigate(s ? `${base}/services` : `${base}/services/${id}`);
  };

  const remove = async () => {
    let open = 0;
    try {
      open = await openBookingsFor(s.id);
    } catch {}
    const warning = open > 0 ? `${open} upcoming booking${open === 1 ? '' : 's'} for this service will stay as they are (the doctor still sees them). ` : '';
    if (!(await confirm({
      title: `Delete ${en(s.name)}?`,
      text: `${warning}It is removed from the website, the fees page and every doctor. To hide it for a while instead, switch off “Bookable”. This cannot be undone.`,
      yes: 'Delete', danger: true,
    }))) return;
    if (await attempt(() => deleteContent('services', s.id), 'Service deleted')) navigate(`${base}/services`);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr] [&>*]:min-w-0">
      <Card title={s ? en(s.name) : 'New service'} actions={s && <Btn small kind="outlineDanger" onClick={remove}>🗑 Delete service</Btn>}>
        <div className="grid gap-4 sm:grid-cols-2">
          {!s && (
            <Field label="Short id" help="Letters and dashes, e.g. play-therapy" error={errors.slug} className="sm:col-span-2">
              <Input value={f.slug} onChange={(e) => set('slug', e.target.value)} />
            </Field>
          )}
          <Field label="Name (English)" error={errors.nameEn}><Input value={f.nameEn} onChange={(e) => set('nameEn', e.target.value)} /></Field>
          <Field label="Name (Urdu)"><Input dir="rtl" value={f.nameUr} onChange={(e) => set('nameUr', e.target.value)} /></Field>
          <Field label="Fee (Rs)" error={errors.fee}><Input type="number" min="0" value={f.fee} onChange={(e) => set('fee', e.target.value)} /></Field>
          <Field label="Emoji"><Input value={f.icon} onChange={(e) => set('icon', e.target.value)} /></Field>
          <Field label="Per (English)"><Input value={f.unitEn} onChange={(e) => set('unitEn', e.target.value)} /></Field>
          <Field label="Per (Urdu)"><Input dir="rtl" value={f.unitUr} onChange={(e) => set('unitUr', e.target.value)} /></Field>
          <Field label="Order" help="1 = first"><Input type="number" value={f.order} onChange={(e) => set('order', e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Toggle label="Bookable" sub="Off hides it from the website" checked={f.active} onChange={(v) => set('active', v)} />
            <Toggle label="Can be done online" sub="Parents may choose a video session" checked={f.online} onChange={(v) => set('online', v)} />
          </div>
          <div className="sm:col-span-2"><Btn onClick={save}>💾 Save</Btn></div>
          {s && <p className="m-0 text-sm text-muted sm:col-span-2">Remember to tick this service on each doctor who offers it (Doctors).</p>}
        </div>
      </Card>
      {s && (
        <Card title="Text on the website">
          <DocForm specs={serviceTextSpecs()} initial={s} saveLabel="💾 Save text" onSave={(data) => attempt(() => saveDoc('services', s.id, data), 'Saved – the website shows it now')} />
        </Card>
      )}
    </div>
  );
}

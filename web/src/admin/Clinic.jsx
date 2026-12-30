/** config/clinic: contact details, opening hours and how parents can pay. */
import { useState } from 'react';
import { saveClinic, watchDoc } from './repo';
import { Btn, Card, Field, Input, Live, PageHead, Textarea, Toggle, useUi, useWatch } from './ui';

export default function Clinic() {
  const state = useWatch((ok, err) => watchDoc('config/clinic', ok, err), []);
  return (
    <>
      <PageHead title="Clinic and payments" sub="Contact details, opening hours and how parents can pay." />
      <Live state={state}>{(c) => <ClinicForm key={c ? 'loaded' : 'empty'} c={c || {}} />}</Live>
    </>
  );
}

const l = (v, lang) => (v && typeof v === 'object' ? v[lang] || '' : lang === 'en' ? v || '' : '');

function ClinicForm({ c }) {
  const { attempt, toast } = useUi();
  const bank = c.bank || {};
  const [f, setF] = useState({
    name: c.name || '', phoneDisplay: c.phoneDisplay || '', whatsapp: c.whatsapp || '', email: c.email || '', mapQuery: c.mapQuery || '',
    addressEn: l(c.address, 'en'), addressUr: l(c.address, 'ur'),
    payAtClinic: c.payAtClinic !== false, bankTransfer: c.bankTransfer === true,
    bankName: bank.bankName || '', accountTitle: bank.accountTitle || '', accountNumber: bank.accountNumber || '', iban: bank.iban || '',
    bankNoteEn: l(bank.note, 'en'), bankNoteUr: l(bank.note, 'ur'),
    daysAhead: String(c.bookingDaysAhead ?? 30),
    hours: (c.hours || []).map((h) => ({ dEn: l(h.days, 'en'), dUr: l(h.days, 'ur'), tEn: l(h.time, 'en'), tUr: l(h.time, 'ur') })),
  });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setHour = (i, k, v) => setF((x) => ({ ...x, hours: x.hours.map((h, j) => (j === i ? { ...h, [k]: v } : h)) }));
  const input = (k, label, extra = {}) => (
    <Field label={label} help={extra.help} error={extra.error}>
      <Input dir={extra.rtl ? 'rtl' : undefined} value={f[k]} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );
  const need = (k) => (f.bankTransfer && !f[k].trim() ? 'Needed for bank transfer' : null);

  const save = async () => {
    if (!f.bankTransfer && !f.payAtClinic) return toast('Keep at least one way to pay switched on, or parents cannot book.', { error: true });
    if (f.bankTransfer && ['bankName', 'accountTitle', 'accountNumber'].some((k) => !f[k].trim())) return toast('Fill in the bank details, or switch bank transfer off.', { error: true });
    const digits = f.phoneDisplay.replace(/[^\d]/g, '');
    const intl = digits.startsWith('0') ? '92' + digits.slice(1) : digits;
    await attempt(() => saveClinic({
      name: f.name.trim(), phoneDisplay: f.phoneDisplay.trim(), phoneHref: `tel:+${intl}`,
      whatsapp: f.whatsapp.trim() ? f.whatsapp.replace(/[^\d]/g, '') : intl,
      email: f.email.trim(), address: { en: f.addressEn.trim(), ur: f.addressUr.trim() }, mapQuery: f.mapQuery.trim(),
      hours: f.hours.filter((h) => h.dEn.trim() || h.tEn.trim()).map((h) => ({ days: { en: h.dEn.trim(), ur: h.dUr.trim() }, time: { en: h.tEn.trim(), ur: h.tUr.trim() } })),
      bankTransfer: f.bankTransfer, payAtClinic: f.payAtClinic,
      bank: { bankName: f.bankName.trim(), accountTitle: f.accountTitle.trim(), accountNumber: f.accountNumber.trim(), iban: f.iban.trim(), note: { en: f.bankNoteEn.trim(), ur: f.bankNoteUr.trim() } },
      bookingDaysAhead: Math.max(1, Math.min(365, Number(f.daysAhead) || 30)),
    }), 'Saved – the website shows it now');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="grid content-start gap-5">
        <Card title="How parents can pay">
          <Toggle label="Pay at the clinic" sub="Cash or card on the day" checked={f.payAtClinic} onChange={(v) => set('payAtClinic', v)} />
          <Toggle label="Bank transfer" sub="Parent uploads a screenshot or receipt when booking" checked={f.bankTransfer} onChange={(v) => set('bankTransfer', v)} />
          {f.bankTransfer && (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {input('bankName', 'Bank name', { error: need('bankName') })}
              {input('accountTitle', 'Account title', { error: need('accountTitle') })}
              {input('accountNumber', 'Account number', { error: need('accountNumber') })}
              {input('iban', 'IBAN')}
              <Field label="Note for parents (English)" className="sm:col-span-2"><Textarea rows={2} value={f.bankNoteEn} onChange={(e) => set('bankNoteEn', e.target.value)} /></Field>
              <Field label="Note for parents (Urdu)" className="sm:col-span-2"><Textarea dir="rtl" rows={2} value={f.bankNoteUr} onChange={(e) => set('bankNoteUr', e.target.value)} /></Field>
            </div>
          )}
        </Card>
        <Card title="Booking">
          <Field label="How many days ahead parents can book" help="1 to 365">
            <Input type="number" min="1" max="365" value={f.daysAhead} onChange={(e) => set('daysAhead', e.target.value)} />
          </Field>
        </Card>
      </div>
      <div className="grid content-start gap-5">
        <Card title="Contact details">
          <div className="grid gap-4 sm:grid-cols-2">
            {input('name', 'Clinic name')}
            {input('phoneDisplay', 'Phone (as shown)', { help: 'e.g. 0316 8019173' })}
            {input('whatsapp', 'WhatsApp number', { help: 'Leave empty to use the phone number' })}
            {input('email', 'Email')}
            <Field label="Address (English)" className="sm:col-span-2"><Textarea rows={2} value={f.addressEn} onChange={(e) => set('addressEn', e.target.value)} /></Field>
            <Field label="Address (Urdu)" className="sm:col-span-2"><Textarea dir="rtl" rows={2} value={f.addressUr} onChange={(e) => set('addressUr', e.target.value)} /></Field>
            <div className="sm:col-span-2">{input('mapQuery', 'Google Maps search text')}</div>
          </div>
        </Card>
        <Card title="Opening hours" actions={<Btn small kind="outline" onClick={() => set('hours', [...f.hours, { dEn: '', dUr: '', tEn: '', tUr: '' }])}>+ Add line</Btn>}>
          <div className="grid gap-3">
            {f.hours.map((h, i) => (
              <div key={i} className="grid gap-2 rounded-2xl bg-cream p-3 sm:grid-cols-2">
                <Input placeholder="Days (English), e.g. Monday – Saturday" value={h.dEn} onChange={(e) => setHour(i, 'dEn', e.target.value)} />
                <Input dir="rtl" placeholder="Days (Urdu)" value={h.dUr} onChange={(e) => setHour(i, 'dUr', e.target.value)} />
                <Input placeholder="Time (English), e.g. 9 AM – 5 PM" value={h.tEn} onChange={(e) => setHour(i, 'tEn', e.target.value)} />
                <Input dir="rtl" placeholder="Time (Urdu)" value={h.tUr} onChange={(e) => setHour(i, 'tUr', e.target.value)} />
                <button type="button" className="cursor-pointer justify-self-start text-sm font-bold text-coral-deep" onClick={() => set('hours', f.hours.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
            {!f.hours.length && <p className="m-0 text-sm text-muted">No opening hours yet.</p>}
          </div>
        </Card>
      </div>
      <div className="lg:col-span-2"><Btn onClick={save}>💾 Save clinic settings</Btn></div>
    </div>
  );
}

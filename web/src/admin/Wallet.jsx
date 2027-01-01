/**
 * Money received: today, this week (Mon–Sun), this month and all time.
 * Doctors see their own payments (Wallet); the admin sees everyone's with a split by doctor (Revenue).
 * A paid fee counts on its appointment date.
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PAY_METHODS, earnings, inPeriod, money, niceDate, niceTime, payLabel, watchPaid } from './repo';
import { useServiceNames } from './Bookings';
import { Card, Empty, Live, PageHead, useWatch } from './ui';

const tones = { today: 'from-teal to-teal-deep', week: 'from-lavender to-[#6b3a94]', month: 'from-leaf-deep to-[#356b40]', total: 'from-ink to-[#141d3d]' };

/** Four coloured totals. onPick(key) makes them buttons. */
export function EarningsTiles({ e, picked, onPick }) {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {['today', 'week', 'month', 'total'].map((k) => {
        const x = e[k];
        const Tag = onPick ? 'button' : 'div';
        return (
          <Tag
            key={k}
            type={onPick ? 'button' : undefined}
            aria-pressed={onPick ? picked === k : undefined}
            onClick={onPick ? () => onPick(k) : undefined}
            className={`rounded-3xl bg-linear-135 p-5 text-start text-white shadow-soft transition ${tones[k]} ${onPick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lift' : ''} ${picked === k ? 'ring-4 ring-sun ring-offset-2 ring-offset-[#f6f3ec]' : ''}`}
          >
            <span className="text-sm font-bold text-white/85">{x.label}</span>
            <strong className="mt-1 block font-brand text-[1.65rem] leading-tight">{money(x.sum)}</strong>
            <span className="text-sm text-white/80">{x.count} payment{x.count === 1 ? '' : 's'}</span>
            {k !== 'total' && (
              <small className="mt-1 block text-[0.72rem] text-white/65">
                {k === 'today' ? niceDate(x.from) : `${niceDate(x.from).replace(/ \d{4}$/, '')} – ${niceDate(x.to)}`}
              </small>
            )}
          </Tag>
        );
      })}
    </div>
  );
}

/** Live totals for one doctor (doctorId) or everyone (null). */
export function useEarnings(doctorId) {
  const state = useWatch((ok, err) => watchPaid(doctorId, ok, err), [doctorId]);
  const e = useMemo(() => (state.data ? earnings(state.data) : null), [state.data]);
  return { state, e, paid: state.data || [] };
}

export default function Wallet({ doctorId = null, base, title, sub }) {
  const { state, e, paid } = useEarnings(doctorId);
  const [period, setPeriod] = useState('month');
  const names = useServiceNames();
  const navigate = useNavigate();
  const isAdmin = doctorId === null;

  return (
    <>
      <PageHead title={title} sub={sub} />
      <Live state={state}>
        {() => {
          const p = e[period];
          const list = paid.filter((b) => inPeriod(b, p));
          const byDoctor = Object.values(
            list.reduce((acc, b) => {
              const k = b.doctorId || '?';
              acc[k] ??= { name: b.doctorName || '—', sum: 0, count: 0 };
              acc[k].sum += Number(b.fee) || 0;
              acc[k].count++;
              return acc;
            }, {}),
          ).sort((a, b) => b.sum - a.sum);
          const byMethod = list.reduce((acc, b) => ((acc[PAY_METHODS[b.paymentMethod] ? b.paymentMethod : 'clinic'] += Number(b.fee) || 0), acc), { bank: 0, doctor: 0, clinic: 0 });
          return (
            <>
              <EarningsTiles e={e} picked={period} onPick={setPeriod} />
              <p className="mt-2 text-sm text-muted">Tap a total to see its payments. Fees count once marked as paid, on the appointment date.</p>

              <div className={`mt-5 grid gap-5 ${isAdmin ? 'lg:grid-cols-[1fr_1.6fr]' : 'lg:grid-cols-[1fr_2fr]'} [&>*]:min-w-0`}>
                <div className="grid content-start gap-5">
                  <Card title={`${p.label} – how it was paid`}>
                    <div className="grid gap-2">
                      {Object.entries(PAY_METHODS).map(([m, x]) => (
                        <div key={m} className="flex justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
                          <span>{x.icon} {m === 'doctor' && !isAdmin ? 'Straight to my account' : x.label}</span>
                          <strong>{money(byMethod[m])}</strong>
                        </div>
                      ))}
                    </div>
                  </Card>
                  {isAdmin && (
                    <Card title={`${p.label} – by doctor`}>
                      {byDoctor.length ? (
                        <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
                          {byDoctor.map((d) => (
                            <li key={d.name} className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:bg-cream">
                              <span className="min-w-0">
                                <strong className="block truncate">{d.name}</strong>
                                <small className="text-muted">{d.count} payment{d.count === 1 ? '' : 's'}</small>
                              </span>
                              <strong className="text-leaf-deep">{money(d.sum)}</strong>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="m-0 text-muted">Nothing paid in this period.</p>
                      )}
                    </Card>
                  )}
                </div>

                <Card title={`${p.label} – payments (${list.length})`}>
                  {list.length ? (
                    <ul className="m-0 grid grid-cols-1 list-none divide-y divide-line/70 p-0">
                      {list.map((b) => (
                        <li key={b.id}>
                          <button type="button" onClick={() => navigate(`${base}/bookings/${b.id}`)} className="flex w-full cursor-pointer items-center gap-3 px-2 py-3 text-start hover:bg-cream">
                            <span className="min-w-0 flex-1">
                              <strong className="block truncate">{b.childName} <span className="font-semibold text-muted">· {names[b.service] || b.service}</span></strong>
                              <small className="block truncate text-muted">
                                {niceDate(b.date)} · {niceTime(b.time)}{isAdmin ? ` · ${b.doctorName}` : ''} · {payLabel(b.paymentMethod).toLowerCase()}
                              </small>
                            </span>
                            <strong className="whitespace-nowrap text-leaf-deep">{money(b.fee)}</strong>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>No payments in this period yet.</Empty>
                  )}
                </Card>
              </div>
            </>
          );
        }}
      </Live>
    </>
  );
}

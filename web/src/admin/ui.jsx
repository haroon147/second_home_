/** Building blocks for the admin panel (toasts, dialogs, buttons, fields, pills). */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { PAYMENT_LABELS, STATUS_LABELS, friendlyError } from './repo';

// ---------- live data ----------
/** Subscribes with subscribe(onData, onError) → stop; re-subscribes when deps change. */
export function useWatch(subscribe, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null });
  useEffect(() => {
    setState({ data: undefined, error: null });
    let stop = () => {};
    try {
      stop = subscribe((data) => setState({ data, error: null }), (error) => setState((s) => ({ ...s, error })));
    } catch (error) {
      setState({ data: undefined, error });
    }
    return () => stop?.();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

/** Runs a one-off loader (e.g. totals); call reload() to run it again. */
export function useLoad(load, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, error: null }));
    load()
      .then((data) => alive && setState({ data, error: null }))
      .catch((error) => alive && setState({ data: undefined, error }));
    return () => {
      alive = false;
    };
  }, [...deps, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: () => setN((x) => x + 1) };
}

// ---------- toasts and dialogs ----------
const UiContext = createContext(null);
export const useUi = () => useContext(UiContext);

export function UiProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);

  const toast = useCallback((text, { error = false } = {}) => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, error }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), error ? 7000 : 3500);
  }, []);

  /** Runs fn; shows `done` or a clear error. Returns true when it worked. */
  const attempt = useCallback(
    async (fn, done) => {
      try {
        await fn();
        if (done) toast(done);
        return true;
      } catch (e) {
        console.error(e);
        toast(friendlyError(e), { error: true });
        return false;
      }
    },
    [toast],
  );

  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ kind: 'confirm', ...opts, resolve })), []);
  const askText = useCallback((opts) => new Promise((resolve) => setDialog({ kind: 'text', ...opts, resolve })), []);

  const close = (value) => {
    dialog?.resolve(value);
    setDialog(null);
  };

  return (
    <UiContext.Provider value={{ toast, attempt, confirm, askText }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[200] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto max-w-lg rounded-2xl px-5 py-3 font-bold text-white shadow-lift ${t.error ? 'bg-coral-deep' : 'bg-ink'}`}>
            {t.text}
          </div>
        ))}
      </div>
      {dialog && <Dialog dialog={dialog} close={close} />}
    </UiContext.Provider>
  );
}

function Dialog({ dialog, close }) {
  const [value, setValue] = useState(dialog.initial || '');
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && close(dialog.kind === 'confirm' ? false : null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cancelValue = dialog.kind === 'confirm' ? false : null;
  const okValue = dialog.kind === 'confirm' ? true : value.trim();
  return (
    <div className="fixed inset-0 z-[150] grid place-items-center bg-ink/45 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && close(cancelValue)}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="dlg-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-lift"
        onSubmit={(e) => {
          e.preventDefault();
          close(okValue);
        }}
      >
        <h2 id="dlg-title" className="mb-2 text-xl">{dialog.title}</h2>
        {dialog.text && <p className="mb-4 text-muted">{dialog.text}</p>}
        {dialog.kind === 'text' &&
          (dialog.lines > 1 ? (
            <textarea ref={ref} className="input mb-4 min-h-32" value={value} placeholder={dialog.hint} onChange={(e) => setValue(e.target.value)} />
          ) : (
            <input ref={ref} className="input mb-4" value={value} placeholder={dialog.hint} onChange={(e) => setValue(e.target.value)} />
          ))}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-sm border-line bg-white text-ink" onClick={() => close(cancelValue)}>
            Cancel
          </button>
          <button ref={dialog.kind === 'confirm' ? ref : undefined} type="submit" className={`btn btn-sm text-white ${dialog.danger ? 'bg-coral-deep' : 'bg-teal-deep'}`}>
            {dialog.yes || 'OK'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------- layout bits ----------
export function PageHead({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="m-0 text-[1.8rem]">{title}</h1>
        {sub && <p className="m-0 mt-1 text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`rounded-3xl border border-line/70 bg-white p-5 shadow-soft sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="m-0 text-lg">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export const Loading = ({ text = 'Loading…' }) => (
  <p className="flex items-center gap-2 py-6 text-muted">
    <span className="size-4 animate-spin rounded-full border-2 border-teal border-t-transparent" /> {text}
  </p>
);
export const Empty = ({ children }) => <p className="rounded-2xl bg-cream px-4 py-6 text-center text-muted">{children}</p>;
export const ErrorBox = ({ error }) =>
  error ? <p className="rounded-2xl bg-coral-soft px-4 py-3 font-bold text-coral-deep">{friendlyError(error)}</p> : null;

/** Shows loading / error / content for a useWatch or useLoad result. */
export function Live({ state, children }) {
  if (state.error) return <ErrorBox error={state.error} />;
  if (state.data === undefined) return <Loading />;
  return children(state.data);
}

/** A button that shows a spinner while its async onClick runs. */
export function Btn({ onClick, children, kind = 'primary', small = false, className = '', type = 'button', disabled, ...rest }) {
  const [busy, setBusy] = useState(false);
  const styles = {
    primary: 'bg-teal-deep text-white hover:bg-teal',
    good: 'bg-leaf-deep text-white hover:brightness-110',
    danger: 'bg-coral-deep text-white hover:brightness-110',
    outline: 'border-line bg-white text-ink hover:border-teal',
    outlineDanger: 'border-coral-soft bg-white text-coral-deep hover:border-coral',
    ghost: 'bg-transparent text-teal-deep hover:bg-teal-soft',
    dark: 'bg-ink text-white',
  };
  return (
    <button
      type={type}
      disabled={busy || disabled}
      className={`btn ${small ? 'btn-sm' : 'px-5 py-2.5'} ${styles[kind]} hover:translate-y-0 ${className}`}
      onClick={
        onClick &&
        (async (e) => {
          setBusy(true);
          try {
            await onClick(e);
          } finally {
            setBusy(false);
          }
        })
      }
      {...rest}
    >
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

// ---------- form fields ----------
export function Field({ label, help, error, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label mb-1.5 text-sm">{label}</span>
      {children}
      {help && <span className="mt-1 block text-[0.82rem] text-muted">{help}</span>}
      {error && <span className="mt-1 block text-[0.85rem] font-bold text-coral-deep">{error}</span>}
    </label>
  );
}
export const Input = (p) => <input {...p} className={`input py-2.5 ${p.className || ''}`} />;
export const Textarea = (p) => <textarea {...p} className={`input min-h-24 py-2.5 ${p.className || ''}`} />;
export const Select = ({ options, ...p }) => (
  <select {...p} className={`input py-2.5 ${p.className || ''}`}>
    {Object.entries(options).map(([v, l]) => (
      <option key={v} value={v}>{l}</option>
    ))}
  </select>
);

export function Toggle({ checked, onChange, label, sub, disabled }) {
  return (
    <label className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-1 py-2 ${disabled ? 'opacity-60' : ''}`}>
      <span>
        <span className="block font-bold">{label}</span>
        {sub && <span className="block text-sm text-muted">{sub}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-teal peer-focus-visible:outline-3 peer-focus-visible:outline-coral after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

/** A red count in the menu (e.g. bookings waiting); hidden at 0. subscribe(ok, err) → stop. */
export function CountBadge({ subscribe }) {
  const { data } = useWatch(subscribe, []);
  return data > 0 ? <span className="rounded-full bg-coral px-2 py-0.5 text-xs font-extrabold text-white">{data}</span> : null;
}

// ---------- pills ----------
const statusColors = {
  pending: 'bg-sun-soft text-[#8a5a00]', confirmed: 'bg-teal-soft text-teal-deep', completed: 'bg-leaf-soft text-leaf-deep',
  no_show: 'bg-lavender-soft text-lavender', cancelled: 'bg-coral-soft text-coral-deep', rejected: 'bg-coral-soft text-coral-deep',
};
const paymentColors = {
  unpaid: 'bg-cream text-muted', submitted: 'bg-lavender-soft text-lavender', verified: 'bg-leaf-soft text-leaf-deep', rejected: 'bg-coral-soft text-coral-deep',
};
export const Pill = ({ className = '', children }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold ${className}`}>{children}</span>
);
export const StatusPill = ({ status }) => <Pill className={statusColors[status] || 'bg-cream'}>{STATUS_LABELS[status] || status}</Pill>;
export const PaymentPill = ({ status }) => <Pill className={paymentColors[status] || 'bg-cream'}>{PAYMENT_LABELS[status] || status}</Pill>;

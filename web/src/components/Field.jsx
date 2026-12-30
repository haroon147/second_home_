import { useLang } from '../i18n';

/** Label + control + error message. Controls inside should use the `input` class. */
export default function Field({ id, label, error, optional, hint, children, className = '' }) {
  const { t } = useLang();
  return (
    <div className={`mb-[18px] ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
          {optional && <span className="font-semibold text-muted"> ({t('common.optional')})</span>}
        </label>
      )}
      {children}
      {hint && !error && <small className="mt-1.5 block text-sm text-muted">{hint}</small>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ id, children }) {
  return (
    <small id={id} role="alert" className="mt-1.5 block text-sm font-bold text-coral-deep">
      {children}
    </small>
  );
}

/** Shown when a form could not be saved: offers WhatsApp and phone instead. */
export function SendFailed({ waHref, phoneHref, phoneDisplay }) {
  const { t } = useLang();
  return (
    <div role="alert" className="mb-4 rounded-2xl border-2 border-coral bg-coral-soft p-4 text-ink">
      <strong className="block">{t('common.sendFailed')}</strong>
      <span className="text-sm">
        {t('common.sendFailedText')}{' '}
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="font-bold">{t('common.whatsapp')}</a>
        {' · '}
        <a href={phoneHref} className="font-bold" dir="ltr">{phoneDisplay}</a>
      </span>
    </div>
  );
}

/** A numbered form section heading. */
export function Legend({ n, children }) {
  return (
    <legend className="mb-[18px] flex items-center gap-3 p-0 font-head text-[1.35rem] font-semibold">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sun font-brand text-[1.05rem]">{n}</span>
      {children}
    </legend>
  );
}

export const isValidPkPhone = (v) => /^(\+92|92|0)3\d{9}$/.test(String(v).replace(/[\s-]/g, ''));

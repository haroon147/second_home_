import { CheckIcon } from './Icons';

/** Celebratory confirmation card shown after a form is sent. */
export default function Success({ title, children }) {
  return (
    <section className="py-[90px]">
      <div className="wrap-narrow">
        <div className="rounded-[40px] bg-white px-6 py-12 text-center shadow-lift sm:px-9 [&_.lead]:mx-auto">
          <div
            aria-hidden="true"
            className="mx-auto mb-6 grid size-[92px] animate-pop place-items-center rounded-full bg-leaf text-white shadow-[0_0_0_12px_var(--color-leaf-soft),0_0_0_24px_rgb(225_241_218/0.5)]"
          >
            <CheckIcon width="40" height="40" />
          </div>
          <h1 className="h1 mb-4">{title}</h1>
          {children}
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';

/**
 * Second Home logo mark (house, children and puzzle heart) from /public/logo-icon.svg;
 * falls back to a simple drawn mark if the image is missing.
 * The full logos are /public/logo-badge.svg and /public/logo-horizontal.svg.
 */
export default function Logo({ size = 52 }) {
  const [failed, setFailed] = useState(false);
  const motion = 'shrink-0 transition-transform duration-500 ease-bounce group-hover:-rotate-8 group-hover:scale-105';

  if (!failed) {
    return (
      <img
        src="/logo-icon.svg"
        alt=""
        width={size}
        height={size}
        onError={() => setFailed(true)}
        className={`${motion} rounded-2xl bg-white object-contain shadow-soft`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={motion}>
      <circle cx="32" cy="32" r="32" fill="#fff" />
      <circle cx="32" cy="32" r="29" fill="none" stroke="var(--color-teal)" strokeWidth="3" />
      <path d="M13 31 32 15l19 16" fill="none" stroke="var(--color-teal)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 47s-10-6.2-10-12.6A5.4 5.4 0 0 1 32 31.5a5.4 5.4 0 0 1 10 2.9C42 40.8 32 47 32 47z" fill="var(--color-lavender)" />
    </svg>
  );
}

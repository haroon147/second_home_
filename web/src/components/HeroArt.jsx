/** Hand-drawn style illustration: a little house on a hill with a sun, clouds and playful shapes. */
export default function HeroArt({ bubble }) {
  return (
    <div className="relative mx-auto w-full max-w-[460px] animate-[rise_1s_0.15s_var(--ease-bounce)_both] md:max-w-none">
      <svg className="block h-auto w-full drop-shadow-[0_30px_40px_rgb(47_125_122/0.18)]" viewBox="0 0 520 480" role="img" aria-label="A friendly house on a hill under a smiling sun">
        <defs>
          <clipPath id="heroClip">
            <path d="M260 20c120 0 230 70 240 190s-70 250-230 250S20 380 20 250 140 20 260 20z" />
          </clipPath>
        </defs>
        <g clipPath="url(#heroClip)">
          <rect width="520" height="480" fill="var(--color-sky-soft)" />
          {/* sun */}
          <g className="origin-[395px_120px] animate-spin-slow">
            <circle cx="395" cy="120" r="46" fill="var(--color-sun)" />
            <g stroke="var(--color-sun)" strokeWidth="7" strokeLinecap="round">
              <path d="M395 52v-16M395 204v-16M327 120h-16M479 120h-16M347 72l-11-11M454 179l-11-11M347 168l-11 11M454 61l-11 11" />
            </g>
            <circle cx="380" cy="114" r="4.5" fill="var(--color-ink)" />
            <circle cx="410" cy="114" r="4.5" fill="var(--color-ink)" />
            <path d="M381 132c8 8 20 8 28 0" stroke="var(--color-ink)" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
          {/* clouds */}
          <g className="animate-drift" fill="#fff">
            <ellipse cx="140" cy="110" rx="52" ry="24" />
            <ellipse cx="170" cy="96" rx="34" ry="26" />
            <ellipse cx="112" cy="100" rx="26" ry="20" />
          </g>
          <g className="animate-[drift_12s_ease-in-out_infinite_reverse]" fill="#fff" opacity=".85">
            <ellipse cx="270" cy="60" rx="34" ry="15" />
            <ellipse cx="290" cy="52" rx="22" ry="16" />
          </g>
          {/* hills */}
          <path d="M-20 360c90-60 190-70 290-30s200 30 270-10v170H-20z" fill="var(--color-leaf-soft)" />
          <path d="M-20 400c120-50 230-40 320-10s170 20 240-10v110H-20z" fill="var(--color-leaf)" />
          {/* house */}
          <g transform="translate(170 205)">
            <rect x="18" y="74" width="164" height="120" rx="10" fill="var(--color-cream)" />
            <path d="M0 86 100 8l100 78" fill="none" stroke="var(--color-coral)" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="140" y="20" width="20" height="40" rx="4" fill="var(--color-coral-deep)" />
            {/* door with heart */}
            <rect x="80" y="122" width="44" height="72" rx="22" fill="var(--color-teal)" />
            <path d="M102 160s-10-6-10-12.5a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3C112 154 102 160 102 160z" fill="var(--color-coral)" />
            {/* windows */}
            <rect x="34" y="106" width="34" height="34" rx="8" fill="var(--color-sun-soft)" stroke="var(--color-teal)" strokeWidth="4" />
            <rect x="136" y="106" width="34" height="34" rx="8" fill="var(--color-sun-soft)" stroke="var(--color-teal)" strokeWidth="4" />
            <path d="M51 106v34M34 123h34M153 106v34M136 123h34" stroke="var(--color-teal)" strokeWidth="3" />
          </g>
          {/* flowers */}
          <g>
            <circle cx="110" cy="392" r="9" fill="var(--color-coral)" />
            <circle cx="110" cy="392" r="3.5" fill="var(--color-sun)" />
            <path d="M110 401v20" stroke="var(--color-leaf-deep)" strokeWidth="3" />
            <circle cx="420" cy="380" r="9" fill="var(--color-lavender)" />
            <circle cx="420" cy="380" r="3.5" fill="var(--color-sun)" />
            <path d="M420 389v22" stroke="var(--color-leaf-deep)" strokeWidth="3" />
            <circle cx="452" cy="398" r="7" fill="var(--color-sun)" />
            <path d="M452 405v18" stroke="var(--color-leaf-deep)" strokeWidth="3" />
          </g>
          {/* tree */}
          <path d="M80 360v-50" stroke="var(--color-coral-deep)" strokeWidth="8" strokeLinecap="round" />
          <circle cx="80" cy="292" r="32" fill="var(--color-leaf-deep)" />
          <circle cx="98" cy="276" r="18" fill="var(--color-leaf)" />
        </g>
        {/* floating shapes outside the clip */}
        <g className="animate-float-fast">
          <circle cx="40" cy="80" r="12" fill="var(--color-coral)" />
          <rect x="470" y="300" width="26" height="26" rx="6" fill="var(--color-lavender)" transform="rotate(18 483 313)" />
          <path d="M478 420l12 22h-24z" fill="var(--color-sun)" />
          <path d="M30 420c6-10 16-10 22 0s16 10 22 0" stroke="var(--color-teal)" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      </svg>
      {bubble && <div className="speech-tail absolute start-0 top-[4%] max-w-[230px] animate-bob rounded-3xl bg-white px-5 py-3.5 font-head font-semibold shadow-lift">{bubble}</div>}
    </div>
  );
}

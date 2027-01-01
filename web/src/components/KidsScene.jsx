/**
 * Hero illustration, animated with GSAP from Home.jsx (classes starting with `ks-` are the animation hooks).
 * Two children playing: one wears ear defenders (common for sensory-sensitive children) and stacks
 * letter blocks; the other holds a heart balloon. Puzzle pieces and the infinity sign (neurodiversity)
 * float around them. Layers marked data-depth move a little with the pointer.
 */
const puzzle =
  'M0 12h16c-2-8 2-12 8-12s10 4 8 12h16v16c8-2 12 2 12 8s-4 10-12 8v16H32c2 8-2 12-8 12s-10-4-8-12H0z';

export default function KidsScene({ label, bubble }) {
  return (
    <div className="ks-scene relative mx-auto w-full max-w-[520px] md:max-w-none">
      {/* soft glow behind the card */}
      <div className="absolute inset-[8%] -z-10 rounded-full bg-[radial-gradient(circle,rgb(21_151_171/0.25),transparent_70%)] blur-2xl" aria-hidden="true" />

      <svg className="ks-svg block h-auto w-full overflow-visible" viewBox="0 0 560 520" role="img" aria-label={label}>
        <defs>
          <linearGradient id="ksSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e0f1fa" />
            <stop offset="1" stopColor="#fff8ec" />
          </linearGradient>
          <linearGradient id="ksInfinity" x1="0" x2="1">
            <stop offset="0" stopColor="var(--color-coral)" />
            <stop offset=".25" stopColor="var(--color-sun)" />
            <stop offset=".5" stopColor="var(--color-leaf)" />
            <stop offset=".75" stopColor="var(--color-teal)" />
            <stop offset="1" stopColor="var(--color-lavender)" />
          </linearGradient>
          <clipPath id="ksClip">
            <path d="M280 18c140 0 252 84 262 214 10 140-90 270-262 270S20 400 18 262C16 120 140 18 280 18z" />
          </clipPath>
        </defs>

        {/* back layer: sky, sun, infinity, clouds */}
        <g data-depth="0.4">
          <path className="ks-blob" d="M280 18c140 0 252 84 262 214 10 140-90 270-262 270S20 400 18 262C16 120 140 18 280 18z" fill="url(#ksSky)" />
          <g clipPath="url(#ksClip)">
            <g className="ks-sun">
              <circle cx="420" cy="132" r="48" fill="var(--color-sun)" opacity=".2" />
              <circle cx="420" cy="132" r="34" fill="var(--color-sun)" />
            </g>
            <g className="ks-cloud" fill="#fff">
              <ellipse cx="128" cy="118" rx="46" ry="20" />
              <ellipse cx="154" cy="104" rx="30" ry="22" />
              <ellipse cx="104" cy="108" rx="22" ry="17" />
            </g>
            <g className="ks-cloud2" fill="#fff" opacity=".8">
              <ellipse cx="330" cy="70" rx="30" ry="13" />
              <ellipse cx="348" cy="62" rx="20" ry="14" />
            </g>
            {/* floor */}
            <path d="M0 392c120-34 250-40 380-22s150 14 180 6v150H0z" fill="var(--color-leaf-soft)" />
          </g>
          <path
            className="ks-infinity"
            d="M200 186c-26 0-44-18-44-40s18-40 44-40c42 0 78 80 120 80 26 0 44-18 44-40s-18-40-44-40c-42 0-78 80-120 80z"
            fill="none"
            stroke="url(#ksInfinity)"
            strokeWidth="11"
            strokeLinecap="round"
          />
        </g>

        {/* middle layer: rug, blocks, children */}
        <g data-depth="1">
          <ellipse className="ks-rug" cx="280" cy="440" rx="200" ry="34" fill="var(--color-lavender-soft)" stroke="#fff" strokeWidth="6" strokeDasharray="2 14" strokeLinecap="round" />

          {/* letter blocks, dropped in one by one */}
          <g className="ks-blocks">
            {[
              { y: 386, c: 'var(--color-coral)', l: 'A', x: 236 },
              { y: 340, c: 'var(--color-teal)', l: 'B', x: 240 },
              { y: 294, c: 'var(--color-sun)', l: 'C', x: 234 },
            ].map((b) => (
              <g key={b.l} className="ks-block" transform={`translate(${b.x} ${b.y})`}>
                <rect width="48" height="46" rx="9" fill={b.c} />
                <rect x="5" y="5" width="38" height="36" rx="6" fill="#fff" opacity=".25" />
                <text x="24" y="33" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="26" fill="#fff">
                  {b.l}
                </text>
              </g>
            ))}
          </g>

          {/* child 1: sitting, ear defenders, reaching for the blocks */}
          <g className="ks-kid1">
            <path d="M118 448c0-56 22-92 64-92s62 36 62 92z" fill="var(--color-sun)" />
            <path d="M150 380c-8 22-6 44 4 58" stroke="#e3ad1c" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".5" />
            <rect x="120" y="432" width="70" height="22" rx="11" fill="var(--color-ink)" />
            <rect x="176" y="436" width="56" height="18" rx="9" fill="var(--color-ink)" />
            <g className="ks-arm1" style={{ transformOrigin: '214px 388px' }}>
              <path d="M214 388c14 4 24 8 28 16" stroke="var(--color-sun)" strokeWidth="18" fill="none" strokeLinecap="round" />
              <circle cx="244" cy="408" r="10" fill="#c98b5a" />
            </g>
            <g className="ks-head1" style={{ transformOrigin: '180px 340px' }}>
              <circle cx="180" cy="318" r="44" fill="#d9a066" />
              <path d="M138 312c0-34 22-50 44-50s42 16 42 44c-12-14-30-20-46-18-14 2-28 12-40 24z" fill="#2b2b3c" />
              {/* ear defenders */}
              <path d="M134 318c0-40 20-62 46-62s46 22 46 62" stroke="var(--color-teal)" strokeWidth="9" fill="none" strokeLinecap="round" />
              <rect x="124" y="304" width="22" height="34" rx="10" fill="var(--color-coral)" />
              <rect x="214" y="304" width="22" height="34" rx="10" fill="var(--color-coral)" />
              <g className="ks-eyes1" style={{ transformOrigin: '182px 318px' }}>
                <circle cx="168" cy="318" r="4.5" fill="var(--color-ink)" />
                <circle cx="196" cy="318" r="4.5" fill="var(--color-ink)" />
              </g>
              <circle cx="160" cy="334" r="6" fill="var(--color-coral)" opacity=".3" />
              <circle cx="204" cy="334" r="6" fill="var(--color-coral)" opacity=".3" />
              <path d="M172 336c6 6 14 6 20 0" stroke="var(--color-ink)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </g>
          </g>

          {/* child 2: standing, waving, holding a heart balloon */}
          <g className="ks-kid2">
            <rect x="350" y="404" width="20" height="44" rx="10" fill="var(--color-ink)" />
            <rect x="378" y="404" width="20" height="44" rx="10" fill="var(--color-ink)" />
            <ellipse cx="360" cy="450" rx="16" ry="7" fill="var(--color-coral-deep)" />
            <ellipse cx="390" cy="450" rx="16" ry="7" fill="var(--color-coral-deep)" />
            <path d="M334 416c0-52 18-80 40-80s40 28 40 80z" fill="var(--color-lavender)" />
            <path d="M406 356c4-4 6-4 8-6" stroke="var(--color-lavender)" strokeWidth="16" strokeLinecap="round" />
            <circle cx="404" cy="352" r="9" fill="#a86b45" />
            <g className="ks-wave" style={{ transformOrigin: '342px 362px' }}>
              <path d="M342 362c-12-10-18-24-20-38" stroke="var(--color-lavender)" strokeWidth="16" fill="none" strokeLinecap="round" />
              <circle cx="322" cy="318" r="9" fill="#a86b45" />
            </g>
            <g className="ks-head2" style={{ transformOrigin: '374px 330px' }}>
              <circle cx="374" cy="296" r="38" fill="#a86b45" />
              <path d="M336 290c2-28 18-42 38-42s36 12 38 38c-8-10-20-18-36-18-14 0-28 8-40 22z" fill="#1f1a2e" />
              <circle cx="410" cy="268" r="11" fill="#1f1a2e" />
              <g className="ks-eyes2" style={{ transformOrigin: '374px 298px' }}>
                <circle cx="362" cy="298" r="4" fill="var(--color-ink)" />
                <circle cx="386" cy="298" r="4" fill="var(--color-ink)" />
              </g>
              <circle cx="354" cy="312" r="5.5" fill="var(--color-coral)" opacity=".3" />
              <circle cx="394" cy="312" r="5.5" fill="var(--color-coral)" opacity=".3" />
              <path d="M364 312c6 7 14 7 20 0" stroke="var(--color-ink)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </g>
          </g>
          <g className="ks-balloon">
            <path className="ks-string" d="M420 176c-6 40 4 70-8 100s-6 52-8 72" stroke="var(--color-ink)" strokeWidth="2" fill="none" opacity=".45" />
            <path d="M420 178s-40-24-40-54a22 22 0 0 1 40-12 22 22 0 0 1 40 12c0 30-40 54-40 54z" fill="var(--color-coral)" />
            <path d="M398 118c4-8 12-10 16-8" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".6" />
          </g>
        </g>

        {/* front layer: puzzle pieces and sparkles */}
        <g data-depth="1.8">
          {[
            { x: 58, y: 236, c: 'var(--color-coral)', s: 0.62, r: -14 },
            { x: 468, y: 300, c: 'var(--color-leaf)', s: 0.55, r: 18 },
            { x: 84, y: 54, c: 'var(--color-sky)', s: 0.48, r: 10 },
            { x: 488, y: 196, c: 'var(--color-lavender)', s: 0.42, r: -22 },
          ].map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <g className="ks-piece" style={{ transformOrigin: '30px 30px' }}>
                <path d={puzzle} fill={p.c} transform={`rotate(${p.r} 30 30) scale(${p.s})`} />
              </g>
            </g>
          ))}
          {[
            [262, 60, 'var(--color-sun)'],
            [516, 384, 'var(--color-teal)'],
            [40, 380, 'var(--color-lavender)'],
            [300, 250, 'var(--color-coral)'],
          ].map(([x, y, c], i) => (
            <path
              key={i}
              className="ks-spark"
              style={{ transformOrigin: `${x}px ${y}px` }}
              d={`M${x} ${y - 12}l3 9 9 3-9 3-3 9-3-9-9-3 9-3z`}
              fill={c}
            />
          ))}
        </g>
      </svg>

      {/* speech bubble */}
      <div className="ks-bubble speech-tail absolute start-[4%] top-[6%] max-w-[250px] rounded-3xl text-balance bg-white px-4 py-3 font-head text-[0.95rem] font-semibold shadow-lift ur:text-sm">
        {bubble}
      </div>
    </div>
  );
}

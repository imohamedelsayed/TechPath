export function HomePageBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer 1 & 2: Full-page soft blurred color fields & gradient orbs */}
      {/* Upper hero — soft blue & muted emerald-teal blooms extending past viewport edges */}
      <div
        className="absolute -top-36 -right-32 h-[38rem] w-[38rem] rounded-full opacity-90 blur-3xl sm:h-[46rem] sm:w-[46rem]"
        style={{
          background:
            'radial-gradient(closest-side, color-mix(in srgb, var(--brand-primary) 16%, transparent), color-mix(in srgb, var(--brand-accent) 7%, transparent) 55%, transparent 78%)',
        }}
      />
      <div
        className="absolute top-12 -left-40 h-[30rem] w-[34rem] rounded-full opacity-85 blur-3xl sm:h-[36rem] sm:w-[40rem]"
        style={{
          background:
            'radial-gradient(closest-side, color-mix(in srgb, var(--status-ok) 12%, transparent), color-mix(in srgb, var(--brand-accent) 6%, transparent) 58%, transparent 78%)',
        }}
      />

      {/* Upper-middle transition — oversized translucent geometric shapes */}
      <div
        className="absolute top-[22%] -left-28 h-[28rem] w-[28rem] rounded-full border border-brand-border/45 sm:h-[36rem] sm:w-[36rem]"
        style={{
          background:
            'radial-gradient(circle at 60% 45%, color-mix(in srgb, var(--brand-accent) 8%, transparent), transparent 68%)',
        }}
      />
      <div
        className="absolute top-[19%] right-[6%] h-44 w-44 rotate-12 rounded-[2.5rem] border border-status-ok-border/50 sm:h-64 sm:w-64"
        style={{
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--status-ok) 6%, transparent), transparent 72%)',
        }}
      />

      {/* Middle page (behind Pillars & empty margins) — soft green & muted slate wash */}
      <div
        className="absolute top-[42%] left-1/2 h-[32rem] w-[66rem] -translate-x-1/2 rounded-full opacity-85 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, color-mix(in srgb, var(--brand-accent) 11%, transparent), color-mix(in srgb, var(--brand-primary) 7%, transparent) 54%, transparent 78%)',
        }}
      />
      <div
        className="absolute top-[46%] -right-44 h-[32rem] w-[32rem] rounded-full border border-brand-border/40 sm:h-[40rem] sm:w-[40rem]"
        style={{
          background:
            'radial-gradient(circle at 35% 50%, color-mix(in srgb, var(--brand-primary) 7%, transparent), transparent 70%)',
        }}
      />

      {/* Lower-middle bridge between Pillars and CTA */}
      <div
        className="absolute top-[68%] left-[12%] h-[24rem] w-[38rem] rounded-full opacity-80 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, color-mix(in srgb, var(--status-ok) 11%, transparent), color-mix(in srgb, var(--brand-primary) 6%, transparent) 56%, transparent 78%)',
        }}
      />
      <div
        className="absolute top-[66%] left-[-6rem] hidden h-56 w-56 rounded-full border border-border-strong/40 sm:block"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand-accent) 6%, transparent), transparent 70%)',
        }}
      />

      {/* Bottom background (behind CTA & footer) */}
      <div
        className="absolute -right-28 -bottom-28 h-[28rem] w-[38rem] rounded-full opacity-90 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, color-mix(in srgb, var(--brand-primary) 13%, transparent), color-mix(in srgb, var(--brand-accent) 8%, transparent) 56%, transparent 78%)',
        }}
      />
      <div
        className="absolute -bottom-20 -left-20 h-[22rem] w-[26rem] rounded-full opacity-75 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, color-mix(in srgb, var(--status-ok) 10%, transparent), transparent 74%)',
        }}
      />

      {/* Layer 3: Alternating subtle grid & dot-matrix textures across page canvas */}
      <div
        className="bg-dot-grid absolute inset-x-0 top-0 h-[48rem] opacity-85"
        style={{
          maskImage: 'radial-gradient(ellipse 90% 75% at 50% 28%, #000 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 75% at 50% 28%, #000 35%, transparent 100%)',
        }}
      />
      <div
        className="bg-fine-grid absolute inset-x-0 top-[36%] h-[42rem] opacity-75"
        style={{
          maskImage: 'radial-gradient(ellipse 88% 72% at 50% 50%, #000 30%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 88% 72% at 50% 50%, #000 30%, transparent 100%)',
        }}
      />
      <div
        className="bg-dot-grid absolute inset-x-0 bottom-0 h-[30rem] opacity-75"
        style={{
          maskImage: 'radial-gradient(ellipse 88% 78% at 55% 75%, #000 25%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 88% 78% at 55% 75%, #000 25%, transparent 100%)',
        }}
      />

      {/* Layer 3b: Full-page continuous SVG geometric arcs, oversized rings, and curved lines */}
      <svg
        viewBox="0 0 1440 1650"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full text-brand opacity-[0.26] dark:opacity-[0.3]"
      >
        <defs>
          <linearGradient id="tp-page-arc-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--status-ok)" stopOpacity="0.1" />
            <stop offset="45%" stopColor="currentColor" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="tp-page-arc-2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--brand-accent)" stopOpacity="0.35" />
            <stop offset="60%" stopColor="currentColor" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--status-ok)" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Upper-right oversized hero rings extending beyond edge */}
        <circle cx="1270" cy="240" r="320" stroke="url(#tp-page-arc-1)" strokeWidth="1.25" />
        <circle
          cx="1270"
          cy="240"
          r="235"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="1"
          strokeDasharray="6 8"
        />

        {/* Continuous sweeping curved path from upper-left hero down into middle-right */}
        <path
          d="M-80 430 C 260 360, 480 140, 880 190 C 1220 232, 1340 480, 1520 560"
          stroke="url(#tp-page-arc-1)"
          strokeWidth="1.4"
        />
        <path
          d="M-60 660 C 280 560, 560 760, 960 690 C 1210 645, 1360 730, 1510 810"
          stroke="url(#tp-page-arc-2)"
          strokeWidth="1.25"
        />

        {/* Middle-left oversized abstract ring spanning Hero-to-Pillars boundary */}
        <circle cx="110" cy="790" r="240" stroke="var(--brand-accent)" strokeOpacity="0.24" strokeWidth="1.2" />
        <circle
          cx="110"
          cy="790"
          r="175"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeDasharray="5 7"
        />

        {/* Lower-middle sweeping curve connecting Pillars to Bottom CTA */}
        <path
          d="M-90 1210 C 240 1090, 580 1320, 980 1180 C 1210 1100, 1360 1140, 1520 1240"
          stroke="url(#tp-page-arc-1)"
          strokeWidth="1.3"
        />
        <path
          d="M1520 1380 C 1180 1470, 860 1340, 460 1460 C 220 1532, 60 1590, -80 1630"
          stroke="url(#tp-page-arc-2)"
          strokeWidth="1.15"
        />

        {/* Bottom-right oversized ring behind CTA & footer */}
        <circle cx="1310" cy="1470" r="250" stroke="var(--status-ok)" strokeOpacity="0.24" strokeWidth="1.2" />
        <circle
          cx="1310"
          cy="1470"
          r="175"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Sparse geometric accent nodes along trajectories */}
        <circle cx="880" cy="190" r="4.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="960" cy="690" r="4" fill="var(--bg-surface)" stroke="var(--brand-accent)" strokeWidth="1.5" />
        <circle cx="980" cy="1180" r="4.5" fill="var(--bg-surface)" stroke="var(--status-ok)" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

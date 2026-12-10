interface AuthLayoutProps {
  children: React.ReactNode
  footer?: React.ReactNode
}

/**
 * White DMC College Foundation seal, recreated as SVG (circular text,
 * book-and-flame center). There is no transparent white-logo asset in the
 * repo yet — swap this component for an <img> once the official file lands
 * in public/assets/logos/.
 */
function SchoolSeal({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      role="img"
      aria-label="DMC College Foundation Dipolog seal"
      className={className}
    >
      <defs>
        <path
          id="school-seal-top"
          d="M 35 120 A 85 85 0 0 1 205 120"
          fill="none"
        />
        <path
          id="school-seal-bottom"
          d="M 35 120 A 85 85 0 0 0 205 120"
          fill="none"
        />
      </defs>

      {/* Seal body */}
      <circle cx="120" cy="120" r="118" fill="#ffffff" />
      <circle
        cx="120"
        cy="120"
        r="112"
        fill="none"
        stroke="#232a35"
        strokeWidth="2"
      />
      <circle
        cx="120"
        cy="120"
        r="72"
        fill="none"
        stroke="#232a35"
        strokeWidth="1.5"
      />

      {/* Circular text */}
      <text
        fontSize="13.5"
        fontWeight="700"
        letterSpacing="1.5"
        fill="#232a35"
      >
        <textPath href="#school-seal-top" startOffset="50%" textAnchor="middle">
          DMC COLLEGE FOUNDATION
        </textPath>
      </text>
      <text fontSize="15" fontWeight="700" letterSpacing="4" fill="#232a35">
        <textPath
          href="#school-seal-bottom"
          startOffset="50%"
          textAnchor="middle"
        >
          DIPOLOG
        </textPath>
      </text>

      {/* Center emblem: flame over an open book, flanked by laurel arcs */}
      <g
        stroke="#232a35"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M84 164 C70 142 70 114 84 92" />
        <path d="M156 164 C170 142 170 114 156 92" />
        <path
          d="M120 74 C129 90 133 99 133 108 a13 13 0 1 1 -26 0 C107 99 111 90 120 74 Z"
          fill="#232a35"
          stroke="none"
        />
        <path d="M120 121 L120 150" />
        <path d="M92 160 C104 152 116 152 120 158 C124 152 136 152 148 160 L148 178 C136 170 124 170 120 176 C116 170 104 170 92 178 Z" />
      </g>
    </svg>
  )
}

export default function AuthLayout({ children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Campus background panel with seal */}
      <div className="relative hidden overflow-hidden bg-background lg:block">
        <img
          src="/assets/backgrounds/dump-bg.jpeg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Dark legibility wash, matching the reference treatment */}
        <div className="absolute inset-0 bg-slate-950/55" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/30"
          aria-hidden="true"
        />

        {/* Centered seal with pulse rings behind it */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative">
            <span
              aria-hidden="true"
              className="auth-logo-pulse absolute inset-0 rounded-full border-2 border-white/70"
            />
            <span
              aria-hidden="true"
              style={{ animationDelay: '1.3s' }}
              className="auth-logo-pulse absolute inset-0 rounded-full border-2 border-white/50"
            />
            <SchoolSeal className="relative size-56" />
          </div>
        </div>

        {/* Semi-S curve divider into the form side */}
        <svg
          aria-hidden="true"
          className="absolute top-0 -right-px h-full w-[90px]"
          viewBox="0 0 90 1000"
          preserveAspectRatio="none"
        >
          <path
            d="M62 0 C20 170 96 330 62 500 C96 670 28 830 62 1000 L90 1000 L90 0 Z"
            fill="var(--background)"
          />
        </svg>
      </div>

      {/* Form side — card-less form centered on the canvas */}
      <div className="flex flex-col">
        <div className="flex flex-1 items-center justify-center p-6 md:p-10">
          <div className="flex w-full max-w-sm flex-col gap-6 text-foreground">
            {children}

            {footer}

            <p className="text-center text-xs text-muted-foreground/60">
              Powered by CCS - Developers
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

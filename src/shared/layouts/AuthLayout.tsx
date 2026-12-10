interface AuthLayoutProps {
  children: React.ReactNode
  footer?: React.ReactNode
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
            <img
              src="/assets/logos/dmc-logo-white.png"
              alt="DMC College Foundation Dipolog seal"
              className="relative w-60 drop-shadow-2xl"
            />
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

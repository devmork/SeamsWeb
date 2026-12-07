interface AuthLayoutProps {
  children: React.ReactNode
  footer?: React.ReactNode
}

export default function AuthLayout({ children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Plain background panel */}
      <div className="relative hidden overflow-hidden bg-background lg:block">
        <img
          src="/assets/backgrounds/hero-bg.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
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

import { BackgroundRippleEffect } from '@/components/ui/background-ripple-effect';

interface AuthLayoutProps {
  children: React.ReactNode
  footer?: React.ReactNode
}

/**
 * Non-split auth layout: the form floats card-less on a full-page
 * Aceternity Background Ripple Effect, with the seal
 * centered above the form. The grid is masked out
 * behind the form column so text stays legible; clicks outside the
 * column fall through to the ripple cells.
 */
export default function AuthLayout({ children, footer }: AuthLayoutProps) {
  return (
    <div className="relative min-h-svh overflow-hidden bg-background">
      <BackgroundRippleEffect
        cellSize={56}
        className="[mask-image:radial-gradient(ellipse_65%_60%_at_50%_45%,transparent_30%,black_75%)]"
      />
      <div className="pointer-events-none relative z-10 flex min-h-svh flex-col items-center justify-center px-6 py-10">
        <div className="pointer-events-auto flex w-full max-w-sm flex-col gap-6 text-foreground">
          {/* Seal */}
          <div className="flex justify-center">
            <img
              src="/assets/logos/dmc-logo-normal.png"
              alt="DMC College Foundation Dipolog seal"
              width={80}
              height={80}
              className="h-20 w-20 object-contain"
            />
          </div>

          {children}

          {footer}

          <p className="text-center text-xs text-muted-foreground/60">
            Powered by CCS - Developers
          </p>
        </div>
      </div>
    </div>
  );
}

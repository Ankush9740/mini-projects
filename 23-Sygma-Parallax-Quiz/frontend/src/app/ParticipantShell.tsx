import type { ReactNode } from 'react';
import { BrandMark } from '../components/ui/BrandMark';

interface ParticipantShellProps {
  children: ReactNode;
  roomCode?: string;
  headerRight?: ReactNode;
  maxWidth?: 'narrow' | 'medium' | 'wide' | 'desktop';
  compactHeader?: boolean;
}

const widthClasses = {
  narrow: 'max-w-md',
  medium: 'max-w-3xl',
  wide: 'max-w-[1380px]',
  desktop: 'max-w-[1480px]',
};

export function ParticipantShell({
  children,
  roomCode,
  headerRight,
  maxWidth = 'wide',
  compactHeader = false,
}: ParticipantShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-dark"
      >
        Skip to main content
      </a>

      <header className="parallax-stage-pattern border-b border-deep-border text-ink-on-dark">
        <div
          className={`mx-auto flex w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 ${
            widthClasses[maxWidth]
          } ${compactHeader ? 'py-3' : 'py-4'}`}
        >
          <BrandMark compact={compactHeader} />

          <div className="flex items-center gap-2.5">
            {headerRight}
            {roomCode && (
              <span
                aria-label={`Room code ${roomCode}`}
                className="tabular-nums rounded-md border border-deep-border bg-deep-elevated px-2.5 py-1 font-mono text-xs font-semibold tracking-[0.08em] text-ink-on-dark"
              >
                #{roomCode}
              </span>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className={`animate-screen-in mx-auto flex w-full flex-1 flex-col px-4 sm:px-6 lg:px-8 ${
          compactHeader ? 'py-4 lg:py-5' : 'py-6 lg:py-8'
        } ${widthClasses[maxWidth]}`}
      >
        {children}
      </main>
    </div>
  );
}

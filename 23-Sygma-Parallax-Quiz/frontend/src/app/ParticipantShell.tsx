import type { ReactNode } from 'react';
import { BrandMark } from '../components/ui/BrandMark';

interface ParticipantShellProps {
  children: ReactNode;
  roomCode?: string;
  headerRight?: ReactNode;
  maxWidth?: 'narrow' | 'medium' | 'wide';
  compactHeader?: boolean;
}

const widthClasses = {
  narrow: 'max-w-md',
  medium: 'max-w-2xl',
  wide: 'max-w-5xl',
};

export function ParticipantShell({
  children,
  roomCode,
  headerRight,
  maxWidth = 'medium',
  compactHeader = false,
}: ParticipantShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="parallax-stage-pattern border-b border-deep-border text-ink-on-dark">
        <div
          className={`mx-auto flex w-full items-center justify-between gap-3 px-4 sm:px-6 ${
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
        className={`animate-screen-in mx-auto flex w-full flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8 ${widthClasses[maxWidth]}`}
      >
        {children}
      </main>
    </div>
  );
}

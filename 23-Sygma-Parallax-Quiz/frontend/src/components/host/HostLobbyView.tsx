import { useMemo, useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink, Play, Users } from 'lucide-react';
import { buildParticipantJoinUrl } from '../../lib/api/config';
import { assignCharacterVariants } from '../../lib/characters';
import type { SessionStateView } from '../../types/protocol';
import { CharacterAvatar } from '../participant/CharacterAvatar';
import { Button } from '../ui/Button';
import { QrJoinCode } from './QrJoinCode';

interface HostLobbyViewProps {
  sessionState: SessionStateView;
  pendingAction: string | null;
  onStartQuiz: () => void;
  onOpenProjector: () => void;
}

export function HostLobbyView({
  sessionState,
  pendingAction,
  onStartQuiz,
  onOpenProjector,
}: HostLobbyViewProps) {
  const [copiedField, setCopiedField] = useState<'code' | 'url' | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const joinUrl = useMemo(
    () => buildParticipantJoinUrl(sessionState.roomCode),
    [sessionState.roomCode],
  );

  const variants = useMemo(
    () => assignCharacterVariants(sessionState.participants),
    [sessionState.participants],
  );

  const connectedCount = useMemo(
    () => sessionState.participants.filter((p) => p.connected).length,
    [sessionState.participants],
  );

  const showLocalhostQrHint =
    typeof window !== 'undefined' &&
    window.location.hostname === 'localhost' &&
    !import.meta.env.VITE_PUBLIC_APP_URL?.trim();

  async function copyText(value: string, field: 'code' | 'url') {
    setCopyError(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const temp = document.createElement('textarea');
        temp.value = value;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(temp);
        if (!ok) throw new Error('Clipboard command failed');
      }
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      setCopyError('Copy blocked by browser permissions — select and copy manually.');
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:items-stretch xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)] xl:gap-6">
      {/* Left column: Room code, QR join area, and primary Start Quiz action */}
      <aside className="flex flex-col overflow-hidden rounded-xl border border-deep-border bg-deep text-ink-on-dark">
        {/* Room identity & dominant room code */}
        <div className="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[11px] font-bold tracking-[0.18em] text-[#CDB7FF] uppercase">
              Room code
            </span>
            <Button
              variant="dark-secondary"
              size="sm"
              icon={
                copiedField === 'code' ? (
                  <Check className="h-3.5 w-3.5 text-success-border" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-lavender" />
                )
              }
              onClick={() => void copyText(sessionState.roomCode, 'code')}
            >
              {copiedField === 'code' ? 'Copied' : 'Copy'}
            </Button>
          </div>

          <p
            aria-label={`Room code ${sessionState.roomCode}`}
            className="tabular-nums mt-1.5 font-mono text-[46px] font-bold leading-none tracking-[0.12em] text-ink-on-dark sm:text-[54px]"
          >
            {sessionState.roomCode}
          </p>

          <div className="mt-4 border-t border-deep-border/80 pt-3">
            <h1 className="truncate text-base font-bold tracking-tight text-ink-on-dark">
              {sessionState.quiz.title}
            </h1>
            <p className="mt-0.5 text-xs text-ink-on-dark-muted">
              <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                {sessionState.quiz.totalQuestions}
              </span>{' '}
              questions
              <span className="mx-1.5 text-lavender/35" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                {sessionState.quiz.pointsPerCorrectAnswer}
              </span>{' '}
              pts / correct
            </p>
          </div>

          {copyError && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-warning-soft">
              {copyError}
            </p>
          )}
        </div>

        {/* Scannable QR join area */}
        <div className="flex flex-col items-center gap-3 border-t border-deep-border/80 bg-[#1B1136] px-5 py-4 sm:px-6 sm:py-5">
          <QrJoinCode url={joinUrl} size={160} />

          <div className="w-full space-y-2 text-center">
            <p className="text-xs font-medium text-[#CFC4EB]">
              Scan to join or open{' '}
              <span className="break-all font-mono text-[11px] text-ink-on-dark">
                {joinUrl}
              </span>
            </p>

            <Button
              variant="dark-ghost"
              size="sm"
              icon={
                copiedField === 'url' ? (
                  <Check className="h-3.5 w-3.5 text-success-border" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-lavender" />
                )
              }
              onClick={() => void copyText(joinUrl, 'url')}
            >
              {copiedField === 'url' ? 'Join URL copied' : 'Copy join URL'}
            </Button>
          </div>

          {showLocalhostQrHint && (
            <p className="flex w-full items-start gap-2 rounded-lg border border-[#FBBF24]/25 bg-[#3A2408]/55 px-3 py-2 text-left text-[11px] leading-snug text-[#FDE68A]/90">
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]"
                aria-hidden="true"
              />
              <span>
                Running on <span className="font-semibold text-ink-on-dark">localhost</span> without{' '}
                <span className="font-mono font-semibold text-ink-on-dark">
                  VITE_PUBLIC_APP_URL
                </span>
                . Phones need a LAN IP or public URL to scan.
              </span>
            </p>
          )}
        </div>

        {/* Primary launch controls */}
        <div className="mt-auto space-y-2 border-t border-deep-border bg-deep px-5 py-4 sm:px-6">
          <Button
            size="lg"
            fullWidth
            loading={pendingAction === 'start'}
            disabled={pendingAction !== null}
            icon={<Play className="h-4 w-4" />}
            onClick={onStartQuiz}
            className="min-h-12 text-sm font-bold tracking-[0.04em] uppercase"
          >
            {pendingAction === 'start' ? 'Starting…' : 'Start quiz'}
          </Button>
          <Button
            variant="dark-secondary"
            size="md"
            fullWidth
            icon={<ExternalLink className="h-4 w-4" />}
            onClick={onOpenProjector}
          >
            Open projector
          </Button>
        </div>
      </aside>

      {/* Right column: Clean live participant roster */}
      <section className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-card lg:max-h-[calc(100dvh-124px)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
              Participants
            </h2>
            {sessionState.participantCount > 0 && (
              <span className="text-xs font-medium text-ink-secondary">
                <span className="tabular-nums font-mono font-semibold text-ink">
                  {connectedCount}
                </span>{' '}
                connected
              </span>
            )}
          </div>

          <p className="tabular-nums font-mono text-sm font-bold text-primary">
            {sessionState.participantCount}
            <span className="font-medium text-ink-secondary">
              /{sessionState.maxParticipants}
            </span>
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {sessionState.participants.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-canvas px-6 py-12 text-center lg:h-full">
              <Users className="h-6 w-6 text-ink-secondary/70" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-ink">No participants yet</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-secondary">
                Share the room code or QR code. Joined players appear here automatically.
              </p>
            </div>
          ) : (
            <ul
              aria-label="Lobby participant list"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3"
            >
              {sessionState.participants.map((participant) => {
                const variantIndex = variants.get(participant.id) ?? 0;
                return (
                  <li
                    key={participant.id}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors duration-150 ${
                      participant.connected
                        ? 'border-border-subtle bg-canvas'
                        : 'border-border-subtle bg-surface-muted/70 opacity-65'
                    }`}
                  >
                    <CharacterAvatar
                      characterId={participant.characterId}
                      variantIndex={variantIndex}
                      size={42}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {participant.displayName}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            participant.connected ? 'bg-success' : 'bg-danger'
                          }`}
                        />
                        {participant.connected ? 'Connected' : 'Offline'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Play, Users } from 'lucide-react';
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
    <div className="space-y-6">
      {/* Primary join panel inspired by clean stage control layouts */}
      <section className="parallax-stage-pattern rounded-xl border border-deep-border p-5 text-ink-on-dark sm:p-7">
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-lavender uppercase">
                Lobby Open · Ready to Join
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink-on-dark sm:text-3xl">
                {sessionState.quiz.title}
              </h1>
              <p className="mt-1 text-sm text-ink-on-dark-muted">
                <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                  {sessionState.quiz.totalQuestions}
                </span>{' '}
                questions ·{' '}
                <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                  {sessionState.quiz.pointsPerCorrectAnswer}
                </span>{' '}
                points per correct answer
              </p>
            </div>

            {/* Room Code prominence */}
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <span className="block text-[11px] font-semibold tracking-[0.14em] text-lavender uppercase">
                  Room code
                </span>
                <p className="tabular-nums mt-1 font-mono text-5xl font-bold tracking-[0.1em] text-ink-on-dark sm:text-6xl">
                  {sessionState.roomCode}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pb-1.5">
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
                  {copiedField === 'code' ? 'Code copied' : 'Copy code'}
                </Button>
                <Button
                  variant="dark-secondary"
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
                  {copiedField === 'url' ? 'Link copied' : 'Copy join URL'}
                </Button>
              </div>
            </div>

            {copyError && (
              <p role="alert" className="text-xs font-medium text-warning-soft">
                {copyError}
              </p>
            )}

            <p className="break-all text-xs text-ink-on-dark-muted">
              Join link: <span className="font-semibold text-ink-on-dark">{joinUrl}</span>
            </p>
          </div>

          {/* Scannable QR Code */}
          <div className="flex flex-col items-center gap-2.5 lg:items-end">
            <QrJoinCode url={joinUrl} size={172} />
            <span className="text-[11px] font-medium text-ink-on-dark-muted">
              Scan to join room #{sessionState.roomCode}
            </span>
          </div>
        </div>
      </section>

      {/* Action toolbar */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-card px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-lavender-soft text-primary">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">
              <span
                key={sessionState.participantCount}
                className="animate-count-bump tabular-nums font-mono text-base text-primary"
              >
                {sessionState.participantCount}
              </span>{' '}
              / {sessionState.maxParticipants} joined
            </p>
            <p className="text-xs text-ink-secondary">
              <span
                key={connectedCount}
                className="animate-count-bump tabular-nums font-mono font-semibold text-ink"
              >
                {connectedCount}
              </span>{' '}
              currently connected
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="lg"
            icon={<ExternalLink className="h-4 w-4" />}
            onClick={onOpenProjector}
          >
            Open projector
          </Button>
          <Button
            size="lg"
            loading={pendingAction === 'start'}
            disabled={pendingAction !== null}
            icon={<Play className="h-4 w-4" />}
            onClick={onStartQuiz}
          >
            {pendingAction === 'start' ? 'Starting…' : 'Start quiz'}
          </Button>
        </div>
      </section>

      {/* Live participant lobby grid */}
      <section className="rounded-xl border border-border-subtle bg-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">Joined participants</h2>
          <span className="text-xs font-medium text-ink-secondary">
            Updates live as players enter or reconnect
          </span>
        </div>

        {sessionState.participants.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-canvas px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">Waiting for participants to join</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Share the 6-digit code or scan the QR code above. Players will appear here automatically.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Lobby participant list"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
          >
            {sessionState.participants.map((participant) => {
              const variantIndex = variants.get(participant.id) ?? 0;
              return (
                <li
                  key={participant.id}
                  className={`animate-pop-in flex items-center gap-3 rounded-xl border p-3 transition-colors ${
                    participant.connected
                      ? 'border-border-subtle bg-canvas'
                      : 'border-border-subtle bg-surface-muted/70 opacity-70'
                  }`}
                >
                  <CharacterAvatar
                    characterId={participant.characterId}
                    variantIndex={variantIndex}
                    size={46}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">
                      {participant.displayName}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full transition-colors ${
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
      </section>
    </div>
  );
}

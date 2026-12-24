import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Radio } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { RoomCodeInput } from '../components/participant/RoomCodeInput';
import { ApiError, parallaxApi } from '../lib/api/client';
import { getParticipantSession, savePendingRoomCode } from '../lib/storage';

export function JoinPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRoom = (searchParams.get('room') ?? '').replace(/\D/g, '').slice(0, 6);
  const [roomCode, setRoomCode] = useState(initialRoom);
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  async function verifyAndContinue(code: string) {
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the full 6-digit room code shown by the host.');
      return;
    }

    setError(undefined);
    setSubmitting(true);

    try {
      const existing = getParticipantSession(code);
      const state = await parallaxApi.getRoomState(code, existing?.participantToken);

      // Rejoin seamlessly if this browser tab already holds a valid session for this room.
      if (existing && state.role === 'participant') {
        if (state.phase === 'finished') {
          navigate(`/results/${code}`);
        } else if (state.phase === 'question' || state.phase === 'reveal') {
          navigate(`/play/${code}`);
        } else {
          navigate(`/lobby/${code}`);
        }
        return;
      }

      if (state.phase === 'finished') {
        setError('This quiz session has already finished.');
        return;
      }

      if (state.phase !== 'lobby') {
        setError('This quiz is already in progress. Only existing participants can reconnect.');
        return;
      }

      if (state.participantCount >= state.maxParticipants) {
        setError(`This room is full (${state.maxParticipants} participants).`);
        return;
      }

      savePendingRoomCode(code);
      navigate('/character');
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 404) {
        setError('No active room found with that 6-digit code. Double-check the screen.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Unable to join room right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verifyAndContinue(roomCode);
  }

  return (
    <div className="parallax-stage-pattern flex min-h-dvh flex-col text-ink-on-dark">
      {/* Top brand bar — text-only PARALLAX identity */}
      <header className="w-full px-4 pt-5 pb-4 sm:px-6 sm:pt-7">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
          <BrandMark size="lg" />
          <span className="inline-flex items-center gap-1.5 rounded-md border border-deep-border bg-deep-elevated px-2.5 py-1 text-[11px] font-semibold text-lavender">
            <Radio className="h-3.5 w-3.5 animate-pulse-dot" aria-hidden="true" />
            Live Quiz
          </span>
        </div>
      </header>

      {/* Balanced viewport-centered main composition */}
      <main className="animate-screen-in mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-14">
          {/* Editorial intro */}
          <section className="max-w-lg">
            <p className="text-xs font-semibold tracking-[0.16em] text-lavender uppercase">
              Participant Entry
            </p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight text-ink-on-dark sm:text-5xl">
              Step into the live quiz.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-ink-on-dark-muted sm:text-lg">
              Enter the 6-digit room code shown on stage, pick your character, and compete in real time.
            </p>

            <dl className="mt-7 hidden border-t border-deep-border pt-5 sm:grid sm:grid-cols-3 sm:gap-4">
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.14em] text-lavender uppercase">
                  Entry
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink-on-dark">
                  <span className="font-mono tabular-nums">6</span>-digit code
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.14em] text-lavender uppercase">
                  Access
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink-on-dark">No account</dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.14em] text-lavender uppercase">
                  Format
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink-on-dark">Live synced</dd>
              </div>
            </dl>
          </section>

          {/* High-presence room-entry card */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="w-full rounded-xl border border-deep-border bg-card p-6 text-ink shadow-lg shadow-black/20 sm:p-8"
          >
            <div className="mb-6 border-b border-border-subtle pb-4">
              <h2 className="text-xl font-bold tracking-tight text-ink">Join a room</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Type or paste the code displayed by the host.
              </p>
            </div>

            <RoomCodeInput
              value={roomCode}
              onChange={(next) => {
                setRoomCode(next);
                if (error) setError(undefined);
              }}
              error={error}
              disabled={submitting}
            />

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={submitting}
              disabled={roomCode.length !== 6}
              icon={<ArrowRight className="h-4 w-4" />}
              className="mt-6"
            >
              {submitting ? 'Checking room…' : 'Join room'}
            </Button>

            <p className="mt-4 text-center text-xs text-ink-secondary">
              You&apos;ll choose your display name and character next.
            </p>
          </form>
        </div>
      </main>

      {/* Restrained footer anchoring the bottom of the viewport */}
      <footer className="w-full border-t border-deep-border/70 px-4 py-4 sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.1em] text-ink-on-dark-muted/80 uppercase">
          <span className="font-display">PARALLAX</span>
          <span>SYGMA 2027</span>
        </div>
      </footer>
    </div>
  );
}

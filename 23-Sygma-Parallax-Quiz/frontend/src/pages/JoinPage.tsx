import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { CursorReactiveGrid } from '../components/participant/CursorReactiveGrid';
import { RoomCodeInput } from '../components/participant/RoomCodeInput';
import { TesseractMark } from '../components/participant/TesseractMark';
import { ApiError, parallaxApi } from '../lib/api/client';
import { getParticipantSession, savePendingRoomCode } from '../lib/storage';

export function JoinPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRoom = (searchParams.get('room') ?? '').replace(/\D/g, '').slice(0, 6);
  const [roomCode, setRoomCode] = useState(initialRoom);
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    document.title = 'Join — PARALLAX';
  }, []);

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
        setVerified(true);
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

      setVerified(true);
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
    <div className="relative isolate flex min-h-dvh flex-col bg-deep text-ink-on-dark">
      <CursorReactiveGrid />

      {/* Top brand bar — text-only PARALLAX identity + prominent rotating tesseract */}
      <header className="relative z-10 w-full px-4 pt-4 pb-2 sm:px-6 lg:px-10 lg:pt-6">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-6">
          <BrandMark size="lg" />
          <TesseractMark />
        </div>
      </header>

      {/* Balanced wide desktop composition with staggered restrained entrance */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 items-center px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <div className="grid w-full items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-20">
          {/* Editorial intro — bold, dominant hierarchy */}
          <section className="max-w-2xl">
            <p
              className="animate-enter-up text-xs font-bold tracking-[0.18em] text-[#CDB7FF] uppercase sm:text-sm"
              style={{ animationDelay: '0ms' }}
            >
              Participant Entry
            </p>
            <h1
              className="animate-enter-up mt-3.5 text-5xl font-bold leading-[1.03] tracking-[-0.025em] text-ink-on-dark sm:text-6xl xl:text-[72px]"
              style={{ animationDelay: '60ms' }}
            >
              Step into the live quiz.
            </h1>
            <p
              className="animate-enter-up mt-5 max-w-xl text-lg leading-relaxed font-medium text-[#DBD2F0] sm:text-xl"
              style={{ animationDelay: '120ms' }}
            >
              Enter the 6-digit room code shown on stage, pick your character, and compete in real time.
            </p>

            <dl
              className="animate-enter-up mt-8 hidden border-t border-deep-border pt-6 sm:grid sm:grid-cols-3 sm:gap-6"
              style={{ animationDelay: '180ms' }}
            >
              <div>
                <dt className="text-xs font-bold tracking-[0.14em] text-lavender uppercase">
                  Entry
                </dt>
                <dd className="mt-1.5 text-base font-bold text-ink-on-dark">
                  <span className="font-mono tabular-nums">6</span>-digit code
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-[0.14em] text-lavender uppercase">
                  Access
                </dt>
                <dd className="mt-1.5 text-base font-bold text-ink-on-dark">No account</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-[0.14em] text-lavender uppercase">
                  Format
                </dt>
                <dd className="mt-1.5 text-base font-bold text-ink-on-dark">Live synced</dd>
              </div>
            </dl>
          </section>

          {/* High-presence room-entry card with flowing clockwise violet energy border */}
          <div
            style={{ animationDelay: '140ms' }}
            className="join-energy-shell animate-enter-up w-full"
          >
            {!verified && <span aria-hidden="true" className="join-energy-aura" />}
            <div
              className={
                verified
                  ? 'relative z-10 rounded-[14px] bg-success p-[2px] shadow-lg shadow-black/40'
                  : 'join-energy-frame'
              }
            >
              <form
                onSubmit={handleSubmit}
                noValidate
                className="relative z-10 w-full rounded-[12px] bg-card p-6 text-ink sm:p-8"
              >
                <div className="mb-6 border-b border-border-subtle pb-4">
                  <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-[26px]">
                    Join a room
                  </h2>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink-secondary">
                    Type or paste the code displayed by the host.
                  </p>
                </div>

                <RoomCodeInput
                  value={roomCode}
                  onChange={(next) => {
                    setRoomCode(next);
                    if (error) setError(undefined);
                    if (verified) setVerified(false);
                  }}
                  error={error}
                  disabled={submitting || verified}
                />

                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                  loading={submitting}
                  disabled={roomCode.length !== 6 || verified}
                  icon={
                    verified ? (
                      <CheckCircle2 className="h-5 w-5 text-success-border" />
                    ) : (
                      <ArrowRight className="h-5 w-5" />
                    )
                  }
                  style={{ animationDelay: '210ms' }}
                  className="animate-enter-up mt-6 min-h-14 text-lg font-bold tracking-[0.01em]"
                >
                  {verified
                    ? 'Room found — entering…'
                    : submitting
                      ? 'Checking room…'
                      : 'Join room'}
                </Button>

                <p className="mt-4 text-center text-[13px] font-medium text-ink-secondary">
                  You&apos;ll choose your display name and character next.
                </p>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Restrained footer anchoring the bottom of the viewport */}
      <footer className="relative z-10 w-full border-t border-deep-border/70 px-4 py-4 sm:px-6 lg:px-10">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.1em] text-ink-on-dark-muted/80 uppercase">
          <span className="font-display">PARALLAX</span>
          <span>SYGMA 2027</span>
        </div>
      </footer>
    </div>
  );
}

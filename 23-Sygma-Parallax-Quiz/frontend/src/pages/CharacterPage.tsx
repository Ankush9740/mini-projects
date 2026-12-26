import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CharacterBackdrop } from '../components/participant/CharacterBackdrop';
import { CharacterPicker } from '../components/participant/CharacterPicker';
import { CharacterPreview } from '../components/participant/CharacterPreview';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { ApiError, parallaxApi } from '../lib/api/client';
import { CHARACTERS } from '../lib/characters';
import {
  clearPendingRoomCode,
  getLastProfile,
  getPendingRoomCode,
  saveParticipantSession,
} from '../lib/storage';

export function CharacterPage() {
  const navigate = useNavigate();
  const [roomCode] = useState<string | null>(() => getPendingRoomCode());
  const lastProfile = getLastProfile();

  const [displayName, setDisplayName] = useState(lastProfile?.displayName ?? '');
  const [characterId, setCharacterId] = useState(
    lastProfile?.characterId && CHARACTERS.some((c) => c.id === lastProfile.characterId)
      ? lastProfile.characterId
      : CHARACTERS[0]!.id,
  );
  const [nameError, setNameError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Choose Character — PARALLAX';
  }, []);

  useEffect(() => {
    if (!roomCode || !/^\d{6}$/.test(roomCode)) {
      navigate('/join', { replace: true });
    }
  }, [roomCode, navigate]);

  if (!roomCode) {
    return null;
  }

  function validateName(value: string): string | undefined {
    const trimmed = value.trim();
    if (!trimmed) return 'Enter a display name so other players can recognize you.';
    if (trimmed.length > 40) return 'Display name must be 40 characters or fewer.';
    return undefined;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!roomCode) return;

    const validationError = validateName(displayName);
    setNameError(validationError);
    setFormError(undefined);
    if (validationError) return;

    setSubmitting(true);
    try {
      const response = await parallaxApi.joinRoom(roomCode, {
        displayName: displayName.trim(),
        characterId,
      });

      saveParticipantSession({
        roomCode: response.roomCode,
        participantId: response.participantId,
        participantToken: response.participantToken,
        displayName: response.participant.displayName,
        characterId: response.participant.characterId,
      });
      clearPendingRoomCode();
      navigate(`/lobby/${response.roomCode}`, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.code === 'DUPLICATE_DISPLAY_NAME') {
          setNameError('That display name is already taken in this room. Try another one.');
          return;
        }
        if (err.code === 'ROOM_FULL') {
          setFormError('This room is now full (50 participants).');
          return;
        }
        if (err.code === 'ROOM_ALREADY_STARTED') {
          setFormError('The host already started this quiz before you could join.');
          return;
        }
        if (err.code === 'ROOM_NOT_FOUND') {
          setFormError('This room is no longer available.');
          return;
        }
      }
      setFormError(err instanceof Error ? err.message : 'Unable to join room. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const nameErrorId = 'displayName-error';
  const nameHintId = 'displayName-hint';
  const nameDescribedBy = [nameError ? nameErrorId : nameHintId].join(' ');

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-deep text-ink-on-dark">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-dark"
      >
        Skip to main content
      </a>

      <CharacterBackdrop />

      {/* Clean dark header harmonizing with JoinPage */}
      <header className="relative z-10 w-full px-4 pt-3.5 pb-2.5 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-3 min-[1536px]:max-w-[1440px] min-[1720px]:max-w-[1580px]">
          <BrandMark compact />

          <div className="flex items-center gap-2.5">
            <Button
              variant="dark-secondary"
              size="sm"
              icon={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={() => navigate('/join')}
            >
              Change code
            </Button>
            <span
              aria-label={`Room code ${roomCode}`}
              className="tabular-nums rounded-md border border-lavender/25 bg-deep-elevated/90 px-2.5 py-1 font-mono text-xs font-semibold tracking-[0.08em] text-ink-on-dark"
            >
              #{roomCode}
            </span>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-center px-4 pt-2 pb-6 sm:px-6 lg:px-8 lg:pb-5 min-[1536px]:max-w-[1440px] min-[1720px]:max-w-[1580px]"
      >
        <form onSubmit={handleSubmit} noValidate className="w-full">
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[minmax(0,368px)_minmax(0,1fr)] xl:gap-8 min-[1536px]:grid-cols-[minmax(0,390px)_minmax(0,1fr)] min-[1536px]:gap-9 min-[1720px]:grid-cols-[minmax(0,410px)_minmax(0,1fr)] min-[1720px]:gap-11">
            {/* Left dock: Editorial header + Player Pass + Name & Confirm */}
            <div className="space-y-4 lg:sticky lg:top-4">
              <div className="animate-enter-up" style={{ animationDelay: '0ms' }}>
                <p className="text-[11px] font-bold tracking-[0.18em] text-[#CDB7FF] uppercase">
                  Participant Setup
                </p>
                <h1 className="mt-1.5 text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-ink-on-dark sm:text-[34px] xl:text-[36px]">
                  Build your player pass
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#CFC4EB]">
                  Choose any character and enter your display name to join.
                </p>
              </div>

              <div className="animate-enter-up" style={{ animationDelay: '60ms' }}>
                <CharacterPreview
                  characterId={characterId}
                  displayName={displayName}
                  roomCode={roomCode}
                />
              </div>

              <div
                className="character-panel-surface animate-enter-up space-y-4 rounded-2xl p-4 sm:p-5"
                style={{ animationDelay: '120ms' }}
              >
                <div className="w-full">
                  <label
                    htmlFor="displayName"
                    className="mb-1.5 block text-sm font-semibold text-ink-on-dark"
                  >
                    Display name
                  </label>
                  <input
                    id="displayName"
                    name="displayName"
                    type="text"
                    autoComplete="nickname"
                    placeholder="e.g. Aarav, Priya, Nova"
                    maxLength={40}
                    value={displayName}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameDescribedBy}
                    disabled={submitting}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (nameError) setNameError(undefined);
                    }}
                    onBlur={() => {
                      if (displayName.length > 0) {
                        setNameError(validateName(displayName));
                      }
                    }}
                    className={`transition-press min-h-12 w-full rounded-lg border bg-[#120926] px-3.5 text-base font-medium text-ink-on-dark placeholder:text-[#9D8EC4]/75 focus-visible:outline-none focus-visible:ring-2 disabled:opacity-60 ${
                      nameError
                        ? 'border-[#F87171]/80 focus-visible:border-[#F87171] focus-visible:ring-[#F87171]/35'
                        : 'border-[#4A3382] hover:border-lavender/65 focus-visible:border-violet focus-visible:ring-violet/45'
                    }`}
                  />
                  {!nameError ? (
                    <p
                      id={nameHintId}
                      className="mt-1.5 text-xs font-medium text-ink-on-dark-muted/85"
                    >
                      <span className="font-mono tabular-nums">{displayName.trim().length}</span>/40
                      characters
                    </p>
                  ) : (
                    <p
                      id={nameErrorId}
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-[#FCA5A5]"
                    >
                      {nameError}
                    </p>
                  )}
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#F87171]/45 bg-[#3B1525]/85 px-3.5 py-2.5 text-sm font-medium text-[#FECACA]"
                  >
                    {formError}
                  </div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                  loading={submitting}
                  icon={<ArrowRight className="h-4 w-4" />}
                  className="min-h-12 shadow-[0_12px_28px_-12px_rgba(145,77,255,0.72)] ring-1 ring-lavender/25"
                >
                  {submitting ? 'Joining lobby…' : 'Confirm & enter lobby'}
                </Button>
              </div>
            </div>

            {/* Right gallery: immersive face-only character selector */}
            <section
              aria-label="Character selection gallery"
              className="character-panel-surface animate-enter-up rounded-2xl p-3.5 sm:p-4 lg:p-4 xl:p-5"
              style={{ animationDelay: '90ms' }}
            >
              <CharacterPicker
                selectedId={characterId}
                onSelect={setCharacterId}
                disabled={submitting}
              />
            </section>
          </div>
        </form>
      </main>
    </div>
  );
}

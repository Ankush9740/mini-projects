import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ParticipantShell } from '../app/ParticipantShell';
import { CharacterPicker } from '../components/participant/CharacterPicker';
import { CharacterPreview } from '../components/participant/CharacterPreview';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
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

  return (
    <ParticipantShell
      roomCode={roomCode}
      maxWidth="wide"
      compactHeader
      headerRight={
        <button
          type="button"
          onClick={() => navigate('/join')}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-deep-border bg-deep-elevated px-2.5 text-xs font-semibold text-ink-on-dark-muted hover:text-ink-on-dark"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Change code
        </button>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start">
          {/* Preview & Name column */}
          <div className="space-y-5 lg:sticky lg:top-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Build your player pass
              </h1>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Pick any character and enter your name to step into the lobby.
              </p>
            </div>

            <CharacterPreview
              characterId={characterId}
              displayName={displayName}
              roomCode={roomCode}
            />

            <div className="space-y-4 rounded-xl border border-border-subtle bg-card p-4 sm:p-5">
              <Input
                label="Display name"
                name="displayName"
                autoComplete="nickname"
                placeholder="e.g. Aarav, Priya, Nova"
                maxLength={40}
                value={displayName}
                error={nameError}
                hint={`${displayName.trim().length}/40 characters`}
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
              />

              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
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
              >
                {submitting ? 'Joining lobby…' : 'Confirm & enter lobby'}
              </Button>
            </div>
          </div>

          {/* Character grid column */}
          <section className="rounded-xl border border-border-subtle bg-card p-4 sm:p-5">
            <CharacterPicker
              selectedId={characterId}
              onSelect={setCharacterId}
              disabled={submitting}
            />
          </section>
        </div>
      </form>
    </ParticipantShell>
  );
}

import { getCharacterById } from '../../lib/characters';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterPreviewProps {
  characterId: string;
  displayName: string;
  roomCode: string;
}

export function CharacterPreview({ characterId, displayName, roomCode }: CharacterPreviewProps) {
  const character = getCharacterById(characterId);
  const previewName = displayName.trim() || 'Your Name';
  const hasName = displayName.trim().length > 0;

  return (
    <section
      aria-label="Selected character preview"
      className="character-pass-surface relative overflow-hidden rounded-2xl p-5 text-ink-on-dark"
    >
      {/* Subtle TESSERACTINUUM-style corner registration marks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-lavender/35"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-lavender/35"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-lavender/25"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 bottom-3 h-2.5 w-2.5 border-r border-b border-lavender/25"
      />

      <div className="relative flex items-center justify-between gap-2 border-b border-lavender/15 pb-3.5">
        <span className="font-sans text-[11px] font-bold tracking-[0.16em] text-lavender uppercase">
          Player Pass
        </span>
        <span className="tabular-nums rounded-md border border-lavender/25 bg-deep/75 px-2.5 py-0.5 font-mono text-xs font-semibold tracking-[0.06em] text-ink-on-dark">
          #{roomCode}
        </span>
      </div>

      <div className="relative mt-4 flex items-center gap-4">
        <div className="relative shrink-0" key={character.id}>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 rounded-2xl opacity-55 blur-md"
            style={{
              background:
                'radial-gradient(circle, rgba(145, 77, 255, 0.52) 0%, rgba(84, 37, 184, 0.12) 60%, transparent 100%)',
            }}
          />
          <div className="animate-pop-in relative rounded-xl border border-lavender/50 bg-deep p-1 shadow-lg shadow-black/40">
            <CharacterAvatar
              characterId={character.id}
              size={88}
              priority
              className="h-[78px] w-[78px] sm:h-[88px] sm:w-[88px]"
            />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`font-display truncate text-xl font-bold tracking-tight sm:text-[22px] ${
              hasName ? 'text-ink-on-dark' : 'text-ink-on-dark-muted/70'
            }`}
          >
            {previewName}
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-lavender">{character.name}</p>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#CFC4EB]">
            {character.description}
          </p>
        </div>
      </div>
    </section>
  );
}

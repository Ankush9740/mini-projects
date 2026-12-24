import { getCharacterById, CHARACTER_THEMES } from '../../lib/characters';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterPreviewProps {
  characterId: string;
  displayName: string;
  roomCode: string;
}

export function CharacterPreview({ characterId, displayName, roomCode }: CharacterPreviewProps) {
  const character = getCharacterById(characterId);
  const theme = CHARACTER_THEMES.find((item) => item.id === character.theme);
  const previewName = displayName.trim() || 'Your Name';

  return (
    <section
      aria-label="Selected character preview"
      className="parallax-stage-pattern rounded-xl border border-deep-border p-5 text-ink-on-dark"
    >
      <div className="flex items-center justify-between gap-2 pb-4">
        <span className="font-sans text-[11px] font-semibold tracking-[0.14em] text-lavender uppercase">
          Player Pass
        </span>
        <span className="tabular-nums rounded-md border border-deep-border bg-deep-elevated px-2.5 py-0.5 font-mono text-xs font-semibold text-ink-on-dark">
          #{roomCode}
        </span>
      </div>

      <div className="flex items-center gap-3.5 sm:gap-4">
        <div className="animate-pop-in shrink-0 rounded-xl border border-lavender/35 bg-deep-elevated p-1.5" key={character.id}>
          <CharacterAvatar
            characterId={character.id}
            size={84}
            priority
            className="h-[72px] w-[72px] sm:h-[84px] sm:w-[84px]"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-xl font-bold tracking-tight text-ink-on-dark">
            {previewName}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-lavender">
            {character.name} · {character.title}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-on-dark-muted">
            {character.description}
          </p>
          {theme && (
            <span className="mt-2.5 inline-block rounded-md border border-deep-border bg-deep-elevated px-2 py-0.5 font-sans text-[10px] font-semibold tracking-[0.1em] text-ink-on-dark-muted uppercase">
              {theme.label}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

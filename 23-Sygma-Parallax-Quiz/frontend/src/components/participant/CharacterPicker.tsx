import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { CHARACTERS, CHARACTER_THEMES, type CharacterThemeId } from '../../lib/characters';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterPickerProps {
  selectedId: string;
  onSelect: (characterId: string) => void;
  disabled?: boolean;
}

type FilterValue = 'all' | CharacterThemeId;

export function CharacterPicker({ selectedId, onSelect, disabled = false }: CharacterPickerProps) {
  const [activeTheme, setActiveTheme] = useState<FilterValue>('all');

  const visibleCharacters = useMemo(() => {
    if (activeTheme === 'all') return CHARACTERS;
    return CHARACTERS.filter((character) => character.theme === activeTheme);
  }, [activeTheme]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink">Choose your character</span>
        <span className="text-xs text-ink-secondary">
          <span className="font-mono font-semibold tabular-nums text-ink">{CHARACTERS.length}</span>{' '}
          available · cosmetic only
        </span>
      </div>

      {/* Theme filter bar */}
      <div
        role="tablist"
        aria-label="Filter characters by theme"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTheme === 'all'}
          onClick={() => setActiveTheme('all')}
          className={`transition-press min-h-9 shrink-0 cursor-pointer rounded-md border px-3 text-xs font-semibold ${
            activeTheme === 'all'
              ? 'border-primary bg-primary text-ink-on-dark'
              : 'border-border-subtle bg-card text-ink-secondary hover:border-border-strong hover:text-ink'
          }`}
        >
          All ({CHARACTERS.length})
        </button>
        {CHARACTER_THEMES.map((theme) => {
          const isActive = activeTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTheme(theme.id)}
              className={`transition-press min-h-9 shrink-0 cursor-pointer rounded-md border px-3 text-xs font-semibold ${
                isActive
                  ? 'border-primary bg-primary text-ink-on-dark'
                  : 'border-border-subtle bg-card text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              {theme.label}
            </button>
          );
        })}
      </div>

      {/* Character grid — sized so portraits and labels never crowd on 375px or desktop */}
      <div
        role="radiogroup"
        aria-label="Character options"
        className="grid grid-cols-2 gap-2.5 min-[375px]:grid-cols-3 sm:grid-cols-4"
      >
        {visibleCharacters.map((character) => {
          const isSelected = character.id === selectedId;
          return (
            <button
              key={character.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelect(character.id)}
              className={`transition-select group relative flex min-w-0 cursor-pointer flex-col items-center rounded-xl border px-2 py-3 text-center sm:px-3 sm:py-3.5 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-violet bg-lavender-soft ring-2 ring-violet/35'
                  : 'border-border-subtle bg-card hover:border-primary/50 hover:bg-lavender-tint'
              }`}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-ink-on-dark ring-2 ring-card"
                >
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
              <CharacterAvatar
                characterId={character.id}
                size={60}
                className="transition-select h-13 w-13 group-hover:scale-[1.03] sm:h-15 sm:w-15"
              />
              <span className="font-display mt-2.5 w-full text-xs leading-tight font-bold text-ink sm:text-[13px]">
                {character.name}
              </span>
              <span className="mt-0.5 w-full text-[11px] leading-snug font-medium text-ink-secondary">
                {character.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

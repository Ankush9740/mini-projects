import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const filterOptions: Array<{ id: FilterValue; label: string }> = useMemo(
    () => [
      { id: 'all', label: `All (${CHARACTERS.length})` },
      ...CHARACTER_THEMES.map((theme) => ({ id: theme.id, label: theme.label })),
    ],
    [],
  );

  const visibleCharacters = useMemo(() => {
    if (activeTheme === 'all') return CHARACTERS;
    return CHARACTERS.filter((character) => character.theme === activeTheme);
  }, [activeTheme]);

  function handleTabKeyDown(index: number, event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (index + delta + filterOptions.length) % filterOptions.length;
    const nextOption = filterOptions[nextIdx];
    if (nextOption) {
      setActiveTheme(nextOption.id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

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
        className="flex flex-wrap gap-1.5 pb-1"
      >
        {filterOptions.map((option, idx) => {
          const isActive = activeTheme === option.id;
          return (
            <button
              key={option.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTheme(option.id)}
              onKeyDown={(e) => handleTabKeyDown(idx, e)}
              className={`transition-press min-h-9 shrink-0 cursor-pointer rounded-md border px-3 text-xs font-semibold ${
                isActive
                  ? 'border-primary bg-primary text-ink-on-dark'
                  : 'border-border-subtle bg-card text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* Character grid — fits all 48 portraits cleanly at 1366x768, 1600x900, 1920x1080 and 375x812 */}
      <div
        role="radiogroup"
        aria-label="Character options"
        className="grid grid-cols-3 gap-2 min-[500px]:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 xl:gap-2.5"
      >
        {visibleCharacters.map((character) => {
          const isSelected = character.id === selectedId;
          return (
            <button
              key={character.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${character.name} — ${character.title}`}
              title={`${character.name} · ${character.title}`}
              disabled={disabled}
              onClick={() => onSelect(character.id)}
              className={`transition-select group relative flex min-w-0 cursor-pointer flex-col items-center rounded-xl border px-1.5 py-2 text-center xl:px-2 xl:py-2.5 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-violet bg-lavender-soft ring-2 ring-violet/35'
                  : 'border-border-subtle bg-card hover:border-primary/50 hover:bg-lavender-tint'
              }`}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-ink-on-dark ring-2 ring-card"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              )}
              <CharacterAvatar
                characterId={character.id}
                size={60}
                className="transition-select aspect-square h-14 w-14 group-hover:scale-[1.03] xl:h-[58px] xl:w-[58px] 2xl:h-16 2xl:w-16"
              />
              <span className="font-display mt-1.5 w-full truncate text-[12px] leading-tight font-bold text-ink">
                {character.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

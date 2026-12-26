import { CHARACTERS, getCharacterImageUrl } from '../../lib/characters';

interface CharacterPickerProps {
  selectedId: string;
  onSelect: (characterId: string) => void;
  disabled?: boolean;
}

export function CharacterPicker({ selectedId, onSelect, disabled = false }: CharacterPickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Character options"
      className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-2.5 lg:grid-cols-8 lg:gap-2.5 xl:gap-3 2xl:gap-3"
    >
      {CHARACTERS.map((character, idx) => {
        const isSelected = character.id === selectedId;
        const imgUrl = getCharacterImageUrl(character.id);
        return (
          <button
            key={character.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={character.name}
            disabled={disabled}
            onClick={() => onSelect(character.id)}
            style={{ backgroundColor: character.bg }}
            className={`character-tile group relative aspect-square w-full cursor-pointer overflow-hidden rounded-xl border focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender disabled:cursor-not-allowed disabled:opacity-55 ${
              isSelected ? 'z-10' : 'border-deep-border/90'
            }`}
          >
            <img
              src={imgUrl}
              alt=""
              aria-hidden="true"
              loading={idx < 24 ? 'eager' : 'lazy'}
              decoding="async"
              className="character-tile-img h-full w-full object-cover object-top select-none"
              draggable={false}
            />
          </button>
        );
      })}
    </div>
  );
}

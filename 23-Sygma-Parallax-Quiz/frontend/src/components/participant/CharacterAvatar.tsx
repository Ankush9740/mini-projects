import {
  getCharacterById,
  getCharacterImageUrl,
  getCharacterVariantStyle,
} from '../../lib/characters';

interface CharacterAvatarProps {
  characterId: string;
  size?: number;
  className?: string;
  /** Assigned variant index when multiple participants share the same character. */
  variantIndex?: number;
  /** Use eager/high-priority loading for above-the-fold portraits. */
  priority?: boolean;
}

export function CharacterAvatar({
  characterId,
  size = 48,
  className = '',
  variantIndex = 0,
  priority = false,
}: CharacterAvatarProps) {
  const c = getCharacterById(characterId);
  const imgUrl = getCharacterImageUrl(characterId);
  const isDuplicateVariant = variantIndex > 0;
  const variant = getCharacterVariantStyle(variantIndex);

  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-lg align-middle ${
        isDuplicateVariant ? 'p-[2px]' : ''
      } ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: isDuplicateVariant ? variant.frameBg : c.bg,
        boxShadow: isDuplicateVariant ? `0 0 0 2px ${variant.ring}` : undefined,
      }}
      title={isDuplicateVariant ? `${c.name} (${variant.label} variant)` : c.name}
    >
      <img
        src={imgUrl}
        alt={`${c.name} — ${c.title}`}
        width={size}
        height={size}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={`h-full w-full object-cover object-top ${
          isDuplicateVariant ? 'rounded-[6px]' : 'rounded-lg'
        }`}
      />
      {isDuplicateVariant && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 bottom-0.5 h-2.5 w-2.5 rounded-full border border-white"
          style={{ backgroundColor: variant.badgeBg }}
        />
      )}
    </span>
  );
}

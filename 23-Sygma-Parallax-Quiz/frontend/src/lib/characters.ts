export type CharacterThemeId =
  | 'vanguard'
  | 'starframe'
  | 'orbit'
  | 'neongrid'
  | 'arcane'
  | 'sygma';

export interface CharacterTheme {
  id: CharacterThemeId;
  label: string;
  tagline: string;
}

export interface CharacterDefinition {
  id: string;
  name: string;
  title: string;
  theme: CharacterThemeId;
  description: string;
  bg: string;
  bgAlt: string;
  primary: string;
  accent: string;
  visor: string;
  variant: number;
}

export const CHARACTER_THEMES: CharacterTheme[] = [
  { id: 'sygma', label: 'SYGMA Rift', tagline: 'Dimensional explorers' },
  { id: 'vanguard', label: 'Vanguard', tagline: 'Masked protectors' },
  { id: 'starframe', label: 'Starframe', tagline: 'Shonen-style rivals' },
  { id: 'orbit', label: 'Deep Orbit', tagline: 'Space voyagers' },
  { id: 'neongrid', label: 'Neon Grid', tagline: 'Cyberpunk runners' },
  { id: 'arcane', label: 'Arcane Guild', tagline: 'Realm adventurers' },
];

export const CHARACTERS: CharacterDefinition[] = [
  // SYGMA Rift (Dimensional explorers)
  {
    id: 'parallax',
    name: 'Parallax',
    title: 'Dual-Axis Scout',
    theme: 'sygma',
    description: 'Reads the answer angle before anyone blinks.',
    bg: '#1D1040',
    bgAlt: '#331A73',
    primary: '#7D42F5',
    accent: '#D5C2FF',
    visor: '#F6F1FF',
    variant: 0,
  },
  {
    id: 'prism',
    name: 'Prism',
    title: 'Refraction Weaver',
    theme: 'sygma',
    description: 'Splits tangled clues into crisp signals.',
    bg: '#1E1138',
    bgAlt: '#3F236F',
    primary: '#914DFF',
    accent: '#63E6BE',
    visor: '#FFFFFF',
    variant: 1,
  },
  {
    id: 'vortex',
    name: 'Vortex',
    title: 'Rift Navigator',
    theme: 'sygma',
    description: 'Stays centered when the timer heats up.',
    bg: '#140F2F',
    bgAlt: '#2C2166',
    primary: '#5425B8',
    accent: '#FF9E64',
    visor: '#FFEBD6',
    variant: 2,
  },
  {
    id: 'zenith',
    name: 'Zenith',
    title: 'Horizon Keeper',
    theme: 'sygma',
    description: 'Calm under pressure, built for the finale.',
    bg: '#190E33',
    bgAlt: '#4A2485',
    primary: '#B99AFF',
    accent: '#FDE047',
    visor: '#160D2D',
    variant: 3,
  },

  // Vanguard (Superhero-inspired originals)
  {
    id: 'aegis',
    name: 'Aegis',
    title: 'Iron Crest',
    theme: 'vanguard',
    description: 'Locked-in focus when every point counts.',
    bg: '#171E3A',
    bgAlt: '#25356B',
    primary: '#3B82F6',
    accent: '#FBBF24',
    visor: '#E0F2FE',
    variant: 0,
  },
  {
    id: 'solaris',
    name: 'Solaris',
    title: 'Dawn Sentinel',
    theme: 'vanguard',
    description: 'High-energy opener with bold instincts.',
    bg: '#3B141A',
    bgAlt: '#6E2226',
    primary: '#F97316',
    accent: '#FDE68A',
    visor: '#FFF7ED',
    variant: 1,
  },
  {
    id: 'volt',
    name: 'Voltstrike',
    title: 'Arc Sprinter',
    theme: 'vanguard',
    description: 'First finger on the buzzer, every round.',
    bg: '#112536',
    bgAlt: '#1B435E',
    primary: '#06B6D4',
    accent: '#FACC15',
    visor: '#ECFEFF',
    variant: 2,
  },
  {
    id: 'kinetic',
    name: 'Kinetic',
    title: 'Pulse Guardian',
    theme: 'vanguard',
    description: 'Turns streaks into unstoppable momentum.',
    bg: '#2A1238',
    bgAlt: '#4F1E66',
    primary: '#D946EF',
    accent: '#A5F3FC',
    visor: '#FDF4FF',
    variant: 3,
  },

  // Starframe (Anime-inspired originals)
  {
    id: 'kael',
    name: 'Kael',
    title: 'Blade Strategist',
    theme: 'starframe',
    description: 'Reads traps three questions ahead.',
    bg: '#192231',
    bgAlt: '#2C3D59',
    primary: '#EF4444',
    accent: '#F1F5F9',
    visor: '#FCA5A5',
    variant: 0,
  },
  {
    id: 'hikari',
    name: 'Hikari',
    title: 'Comet Runner',
    theme: 'starframe',
    description: 'Bright mind, fearless under a ticking clock.',
    bg: '#2B1838',
    bgAlt: '#4E2A69',
    primary: '#F472B6',
    accent: '#FDE047',
    visor: '#FFF1F2',
    variant: 1,
  },
  {
    id: 'renji',
    name: 'Renji',
    title: 'Storm Duelist',
    theme: 'starframe',
    description: 'Never skips a tough question or rematch.',
    bg: '#132426',
    bgAlt: '#1E4045',
    primary: '#14B8A6',
    accent: '#FDBA74',
    visor: '#CCFBF1',
    variant: 2,
  },
  {
    id: 'mira',
    name: 'Mira',
    title: 'Starlight Tactician',
    theme: 'starframe',
    description: 'Quiet precision with a clutch finish.',
    bg: '#1E1B3A',
    bgAlt: '#36306B',
    primary: '#818CF8',
    accent: '#67E8F9',
    visor: '#EEF2FF',
    variant: 3,
  },

  // Deep Orbit (Sci-fi explorers)
  {
    id: 'astra',
    name: 'Astra',
    title: 'Orbital Pilot',
    theme: 'orbit',
    description: 'Plots clean trajectories across trivia fields.',
    bg: '#0E1C2F',
    bgAlt: '#1A3454',
    primary: '#E2E8F0',
    accent: '#38BDF8',
    visor: '#7DD3FC',
    variant: 0,
  },
  {
    id: 'kepler',
    name: 'Kepler',
    title: 'Beacon Engineer',
    theme: 'orbit',
    description: 'Built on steady telemetry and sharp logic.',
    bg: '#17212B',
    bgAlt: '#2C3F50',
    primary: '#F59E0B',
    accent: '#E2E8F0',
    visor: '#FEF3C7',
    variant: 1,
  },
  {
    id: 'nova',
    name: 'Novacore',
    title: 'Exo Surveyor',
    theme: 'orbit',
    description: 'Charts the unknown with bold leaps.',
    bg: '#23132E',
    bgAlt: '#432059',
    primary: '#C084FC',
    accent: '#34D399',
    visor: '#F3E8FF',
    variant: 2,
  },
  {
    id: 'drifter',
    name: 'Drifter',
    title: 'Void Cartographer',
    theme: 'orbit',
    description: 'Finds shortcuts when options look identical.',
    bg: '#101F1C',
    bgAlt: '#1D3B34',
    primary: '#10B981',
    accent: '#A7F3D0',
    visor: '#ECFDF5',
    variant: 3,
  },

  // Neon Grid (Cyberpunk runners)
  {
    id: 'cipher',
    name: 'Cipher',
    title: 'Signal Breaker',
    theme: 'neongrid',
    description: 'Decodes trick phrasing in milliseconds.',
    bg: '#121121',
    bgAlt: '#231F47',
    primary: '#22D3EE',
    accent: '#A855F7',
    visor: '#CFFAFE',
    variant: 0,
  },
  {
    id: 'glitch',
    name: 'Glitch',
    title: 'Static Ghost',
    theme: 'neongrid',
    description: 'Unpredictable wild card in the top ten.',
    bg: '#231026',
    bgAlt: '#451D4A',
    primary: '#FB7185',
    accent: '#2DD4BF',
    visor: '#FFE4E6',
    variant: 1,
  },
  {
    id: 'proxy',
    name: 'Proxy',
    title: 'Relay Phantom',
    theme: 'neongrid',
    description: 'Always synced, never drops a frame.',
    bg: '#111827',
    bgAlt: '#1F2F4B',
    primary: '#A3E635',
    accent: '#38BDF8',
    visor: '#ECFCCB',
    variant: 2,
  },
  {
    id: 'vector',
    name: 'Vector',
    title: 'Grid Synth',
    theme: 'neongrid',
    description: 'Calculates odds straight down the line.',
    bg: '#1A132B',
    bgAlt: '#332257',
    primary: '#F43F5E',
    accent: '#C4B5FD',
    visor: '#FFE4E6',
    variant: 3,
  },

  // Arcane Guild (Fantasy adventurers)
  {
    id: 'runeblade',
    name: 'Runeblade',
    title: 'Glyph Knight',
    theme: 'arcane',
    description: 'Sworn to crisp logic and steady hands.',
    bg: '#1B1A2E',
    bgAlt: '#312E52',
    primary: '#60A5FA',
    accent: '#FBBF24',
    visor: '#EFF6FF',
    variant: 0,
  },
  {
    id: 'pyre',
    name: 'Pyrewatch',
    title: 'Ember Scholar',
    theme: 'arcane',
    description: 'Burns through deep trivia lore.',
    bg: '#2E1510',
    bgAlt: '#542619',
    primary: '#FB923C',
    accent: '#FEF08A',
    visor: '#FFF7ED',
    variant: 1,
  },
  {
    id: 'verdant',
    name: 'Verdant',
    title: 'Thorn Ranger',
    theme: 'arcane',
    description: 'Patient observer waiting for the strike.',
    bg: '#12261C',
    bgAlt: '#214A35',
    primary: '#34D399',
    accent: '#FDE68A',
    visor: '#ECFDF5',
    variant: 2,
  },
  {
    id: 'sage',
    name: 'Archsage',
    title: 'Chronicle Keeper',
    theme: 'arcane',
    description: 'Remembers obscure facts from everywhere.',
    bg: '#221738',
    bgAlt: '#3E2A66',
    primary: '#C084FC',
    accent: '#FCD34D',
    visor: '#FAF5FF',
    variant: 3,
  },
];

export interface CharacterColorVariant {
  id: number;
  label: string;
  frameBg: string;
  ring: string;
  badgeBg: string;
}

export const CHARACTER_COLOR_VARIANTS: CharacterColorVariant[] = [
  { id: 0, label: 'Violet', frameBg: '#221445', ring: '#914DFF', badgeBg: '#5425B8' },
  { id: 1, label: 'Amber', frameBg: '#FFF4E0', ring: '#D97706', badgeBg: '#B45309' },
  { id: 2, label: 'Emerald', frameBg: '#E8F7F0', ring: '#059669', badgeBg: '#047857' },
  { id: 3, label: 'Cyan', frameBg: '#E0F2FE', ring: '#0284C7', badgeBg: '#0369A1' },
  { id: 4, label: 'Coral', frameBg: '#FFE4E6', ring: '#E11D48', badgeBg: '#BE123C' },
  { id: 5, label: 'Indigo', frameBg: '#EEF2FF', ring: '#4F46E5', badgeBg: '#4338CA' },
  { id: 6, label: 'Lime', frameBg: '#ECFCCB', ring: '#65A30D', badgeBg: '#4D7C0F' },
  { id: 7, label: 'Orange', frameBg: '#FFEDD5', ring: '#EA580C', badgeBg: '#C2410C' },
];

export function getCharacterImageUrl(id: string): string {
  const resolved = CHARACTER_BY_ID.get(id) ?? CHARACTERS[0]!;
  return `/characters/${resolved.id}.png`;
}

export function getCharacterVariantStyle(variantIndex = 0): CharacterColorVariant {
  const safeIdx = Math.abs(variantIndex) % CHARACTER_COLOR_VARIANTS.length;
  return CHARACTER_COLOR_VARIANTS[safeIdx]!;
}

/**
 * Assigns stable, deterministic background colour variant indices when multiple
 * participants choose the same character. Ordered by immutable join timestamp + id
 * so every screen (host, participant, projector) agrees without locking or reassigning.
 */
export function assignCharacterVariants(
  participants: ReadonlyArray<{ id: string; characterId: string; joinedAt: number }>,
): Map<string, number> {
  const sorted = [...participants].sort((a, b) => {
    if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
    return a.id.localeCompare(b.id);
  });

  const seenCount = new Map<string, number>();
  const assigned = new Map<string, number>();

  for (const participant of sorted) {
    const count = seenCount.get(participant.characterId) ?? 0;
    assigned.set(participant.id, count);
    seenCount.set(participant.characterId, count + 1);
  }

  return assigned;
}

export const CHARACTER_BY_ID = new Map<string, CharacterDefinition>(
  CHARACTERS.map((char) => [char.id, char]),
);

export function getCharacterById(id: string): CharacterDefinition {
  return CHARACTER_BY_ID.get(id) ?? CHARACTERS[0]!;
}

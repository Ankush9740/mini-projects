export const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function getOptionLetter(index: number): string {
  return OPTION_LETTERS[index] ?? String(index + 1);
}

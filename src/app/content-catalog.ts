import c4Bundle from '../assets/content/c4-themes.json';
import type { Lexeme, Theme } from '../domain/content/validator';

interface BundleShape {
  readonly contentVersion: string;
  readonly themes: readonly Theme[];
  readonly lexemes: readonly Lexeme[];
}

const bundle = c4Bundle as unknown as BundleShape;
const lexemeMap = new Map(bundle.lexemes.map((lex) => [lex.lexemeId, lex]));
const lexemeByGridForm = new Map<string, Lexeme>();
for (const lex of bundle.lexemes) {
  if (!lexemeByGridForm.has(lex.gridForm)) {
    lexemeByGridForm.set(lex.gridForm, lex);
  }
}

export function findBuiltinLexemeByGridForm(gridForm: string): Lexeme | undefined {
  return lexemeByGridForm.get(gridForm);
}

export function getContentVersion(): string {
  return bundle.contentVersion;
}

export function listBuiltinThemes(): readonly Theme[] {
  return bundle.themes;
}

export function getDailyThemeOrder(): readonly string[] {
  return bundle.themes.map((t) => t.themeId);
}

export function getThemeById(themeId: string): Theme | undefined {
  return bundle.themes.find((t) => t.themeId === themeId);
}

export function getCandidatesForThemes(themeIds: readonly string[]): Lexeme[] {
  const result: Lexeme[] = [];
  for (const id of themeIds) {
    const theme = getThemeById(id);
    if (!theme) { continue; }
    for (const lexId of theme.lexemeIds) {
      const lex = lexemeMap.get(lexId);
      if (lex) {
        result.push(lex);
      }
    }
  }
  return result;
}

export function pickRandomThemeId(seedMs: number): string {
  const themes = bundle.themes;
  const idx = Math.abs(Math.floor(seedMs)) % themes.length;
  return themes[idx]?.themeId ?? 'ireland';
}

export function formatThemeLabel(themeIds: readonly string[]): string {
  if (themeIds.length === 0) {
    return 'Mixed Themes';
  }
  if (themeIds.length === 1) {
    return getThemeById(themeIds[0] ?? '')?.name ?? 'Puzzle';
  }
  const names = themeIds
    .map((id) => getThemeById(id)?.name)
    .filter((name): name is string => Boolean(name));
  return names.length <= 2 ? names.join(' & ') : `${names[0] ?? 'Mixed'} + ${String(names.length - 1)} more`;
}

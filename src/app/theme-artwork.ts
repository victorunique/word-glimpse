import heroActiveUrl from '../assets/illustrations/hero-active.svg';
import heroCultureUrl from '../assets/illustrations/hero-culture.svg';
import heroFoodUrl from '../assets/illustrations/hero-food.svg';
import heroNatureUrl from '../assets/illustrations/hero-nature.svg';
import heroTechUrl from '../assets/illustrations/hero-tech.svg';
import heroTravelUrl from '../assets/illustrations/hero-travel.svg';

export interface ThemeArtworkSpec {
  readonly src: string;
  readonly badgeBg: string;
  readonly badgeFg: string;
  readonly label: string;
}

const ARTWORK_RULES: readonly { readonly pattern: RegExp; readonly spec: ThemeArtworkSpec }[] = [
  {
    pattern: /tech|science|astronomy|geology/i,
    spec: { src: heroTechUrl, badgeBg: '#EEF2FF', badgeFg: '#4338CA', label: 'Tech & Science' },
  },
  {
    pattern: /geography|travel/i,
    spec: { src: heroTravelUrl, badgeBg: '#E0F2FE', badgeFg: '#0369A1', label: 'Geography & Travel' },
  },
  {
    pattern: /food|drink/i,
    spec: { src: heroFoodUrl, badgeBg: '#FFF1F2', badgeFg: '#BE123C', label: 'Food & Drink' },
  },
  {
    pattern: /animal|nature/i,
    spec: { src: heroNatureUrl, badgeBg: '#ECFDF5', badgeFg: '#047857', label: 'Animals & Nature' },
  },
  {
    pattern: /culture|art|history|education|vocabulary|festival/i,
    spec: { src: heroCultureUrl, badgeBg: '#F3E8FF', badgeFg: '#6D28D9', label: 'Culture & Learning' },
  },
];

const DEFAULT_ARTWORK: ThemeArtworkSpec = {
  src: heroActiveUrl,
  badgeBg: '#E6FAF8',
  badgeFg: '#0F6E6D',
  label: 'Active & Living',
};

export function resolveThemeArtwork(category: string | undefined): ThemeArtworkSpec {
  if (!category) {
    return DEFAULT_ARTWORK;
  }
  const match = ARTWORK_RULES.find((rule) => rule.pattern.test(category));
  return match ? match.spec : DEFAULT_ARTWORK;
}

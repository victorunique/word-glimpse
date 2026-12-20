import { describe, expect, it } from 'vitest';
import { resolveThemeArtwork } from '../../src/app/theme-artwork';

describe('resolveThemeArtwork', () => {
  it('maps each theme category to its matching vibrant illustration spec', () => {
    expect(resolveThemeArtwork('Technology').label).toBe('Tech & Science');
    expect(resolveThemeArtwork('Science & Tech').label).toBe('Tech & Science');
    expect(resolveThemeArtwork('Geography & Travel').label).toBe('Geography & Travel');
    expect(resolveThemeArtwork('Food & Drink').label).toBe('Food & Drink');
    expect(resolveThemeArtwork('Animals & Nature').label).toBe('Animals & Nature');
    expect(resolveThemeArtwork('Culture & Arts').label).toBe('Culture & Learning');
    expect(resolveThemeArtwork('History & Heritage').label).toBe('Culture & Learning');
    expect(resolveThemeArtwork('Education').label).toBe('Culture & Learning');
    expect(resolveThemeArtwork('English Vocabulary').label).toBe('Culture & Learning');
  });

  it('falls back to Active & Living artwork for sports, home, health, or undefined category', () => {
    expect(resolveThemeArtwork('Sports & Outdoors').label).toBe('Active & Living');
    expect(resolveThemeArtwork('Home & Living').label).toBe('Active & Living');
    expect(resolveThemeArtwork(undefined).label).toBe('Active & Living');
  });
});

import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Lexeme, Theme } from '../../src/domain/content/validator';
import { generatePuzzle } from '../../src/domain/generator/generator';
import { GENERATOR_VERSION, RULES_VERSION } from '../../src/domain/generator/types';

interface BundleShape {
  readonly contentVersion: string;
  readonly themes: readonly Theme[];
  readonly lexemes: readonly Lexeme[];
}

function getReferenceSnapshot(difficulty: 'beginner' | 'expert', seed: string) {
  const raw = readFileSync(resolve(process.cwd(), 'src/assets/content/c4-themes.json'), 'utf8');
  const bundle = JSON.parse(raw) as BundleShape;
  const theme = bundle.themes.find((t) => t.themeId === 'ireland');
  const map = new Map(bundle.lexemes.map((l) => [l.lexemeId, l]));
  const candidates = (theme?.lexemeIds ?? [])
    .map((id) => map.get(id))
    .filter((l): l is Lexeme => Boolean(l));

  const res = generatePuzzle(
    {
      puzzleId: `p-ireland-${difficulty}-${seed}`,
      seed,
      source: 'builtin',
      themeIds: ['ireland'],
      difficulty,
      rulesVersion: RULES_VERSION,
      generatorVersion: GENERATOR_VERSION,
      contentVersion: bundle.contentVersion,
    },
    candidates,
  );
  if (!res.ok) {
    throw new Error(res.message);
  }
  return res.snapshot;
}

test('produces byte-identical 15x15 Expert grid in Chromium, Firefox, and WebKit as Node', async ({
  page,
}) => {
  const seed = 'c2-verify-ireland-expert';
  const expected = getReferenceSnapshot('expert', seed);
  const expectedFlat = expected.grid.map((r) => r.join('')).join('');

  await page.goto(`/?theme=ireland&difficulty=expert&seed=${seed}`);
  await page.getByRole('button', { name: 'Start Playing' }).click();

  const grid = page.getByRole('grid', { name: /15 by 15/i });
  await expect(grid).toBeVisible();
  expect(await grid.getAttribute('data-board-flat')).toBe(expectedFlat);
});

test('completes a full Beginner Classic game with reversed-tip, IndexedDB reload resume, and Results', async ({
  page,
}) => {
  const seed = 'p4-e2e-beginner';
  const expected = getReferenceSnapshot('beginner', seed);

  await page.goto(`/?theme=ireland&difficulty=beginner&seed=${seed}`);
  await page.getByRole('button', { name: 'Start Playing' }).click();

  await expect(page.getByRole('grid', { name: /6 by 6/i })).toBeVisible();

  // T02: Reversed selection on first word must NOT score and shows tip
  const first = expected.placements[0];
  expect(first).toBeDefined();
  if (!first) { return; }
  await page.locator(`[data-cell="${String(first.end.row)}-${String(first.end.col)}"]`).click();
  await page.locator(`[data-cell="${String(first.start.row)}-${String(first.start.col)}"]`).click();
  await expect(page.getByText('Start with the first letter.')).toBeVisible();

  // Forward selection finds first word
  await page.locator(`[data-cell="${String(first.start.row)}-${String(first.start.col)}"]`).click();
  await page.locator(`[data-cell="${String(first.end.row)}-${String(first.end.col)}"]`).click();
  await expect(page.getByText(new RegExp(`1 / ${String(expected.targets.length)}`))).toBeVisible();

  // Reload page -> restores active game in paused state from IndexedDB
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Continue Playing' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue Playing' }).click();
  await expect(page.getByRole('heading', { name: 'Game Paused' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).first().click();

  // Solve remaining words
  for (const p of expected.placements.slice(1)) {
    await page.locator(`[data-cell="${String(p.start.row)}-${String(p.start.col)}"]`).click();
    await page.locator(`[data-cell="${String(p.end.row)}-${String(p.end.col)}"]`).click();
  }

  await expect(page.getByText(/completed · classic/i)).toBeVisible();
});

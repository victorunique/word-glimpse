import { expect, test } from '@playwright/test';

async function dismissOnboarding(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Start Playing' }).click();
}

test.describe('Phase 7 Custom Word Lists & English Learning Word Card (T08, T09, T15, T18)', () => {
  test.use({ serviceWorkers: 'block' });
  test('T08, T09, T15, T18: zero background uploads, explicit single-word lookup, CSV/text preview, and active snapshot survives list deletion', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    await page.context().route('**/*', async (route) => {
      const url = route.request().url();
      if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
        await route.continue();
        return;
      }
      externalRequests.push(url);
      await route.fulfill({ status: 503, body: 'Service Unavailable' });
    });

    await page.goto('/');
    await dismissOnboarding(page);

    // T09: Import custom words with duplicates and invalid chars -> preview reports exact issues
    await page.getByRole('button', { name: 'My Word Lists' }).click();
    await expect(page.getByRole('heading', { name: 'My Word Lists' })).toBeVisible();
    await page
      .getByLabel('Words input')
      .fill('quix, zeph, vorn, plim, kelt, drav, quix, bad99!');
    await expect(page.getByText(/Preview: 6 valid unique words · 2 issues/i)).toBeVisible();
    await page.getByRole('button', { name: /Save Word List \(6\)/i }).click();

    // T18: Launch custom list > Beginner maxTargets (5) -> preview shows Saved list: 6 words vs This puzzle: 5 words
    const savedSection = page.getByRole('region', { name: /Saved Lists/i });
    await savedSection.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByText(/Saved list: 6 words · This puzzle: 5 words/i)).toBeVisible();
    await page.getByRole('button', { name: 'Start Puzzle' }).click();
    await expect(page.getByRole('grid')).toBeVisible();

    // Delete the custom list while game is active -> returning to Play still preserves the board snapshot!
    await page.getByRole('button', { name: 'My Lists' }).click();
    await savedSection.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText(/Create your first word list/i)).toBeVisible();
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('grid')).toBeVisible();

    // Reveal to inspect WordCard on ResultsView
    await page.getByRole('button', { name: 'Reveal' }).click();
    await page.getByRole('button', { name: 'Reveal answers' }).click();
    await expect(page.getByRole('heading', { name: 'Review Words' })).toBeVisible();

    // Open WordCard for an unknown custom word -> STILL ZERO external requests!
    const firstWordBtn = page.locator('ul button').first();
    const wordText = (await firstWordBtn.textContent())?.trim() ?? '';
    await firstWordBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(externalRequests).toHaveLength(0);

    // T08: Explicitly click "Look up online" -> exactly ONE request for that single word; failure handled gracefully
    await page.getByRole('button', { name: 'Look up online' }).click();
    await expect(page.getByText("Couldn't look up this word.")).toBeVisible();
    expect(externalRequests).toHaveLength(1);
    expect(externalRequests[0]).toContain('api.dictionaryapi.dev/api/v2/entries/en/');

    // Save word to Vocabulary, close WordCard, and verify in My Vocabulary
    await page.getByRole('button', { name: 'Save Word' }).click();
    await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Vocab' }).click();
    await expect(page.getByRole('heading', { name: 'My Vocabulary' })).toBeVisible();
    if (wordText) {
      await expect(page.getByRole('button', { name: new RegExp(wordText.split(' ')[0] ?? '', 'i') })).toBeVisible();
    }
  });
});

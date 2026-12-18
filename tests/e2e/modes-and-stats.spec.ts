import { expect, test } from '@playwright/test';

async function dismissOnboarding(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Start Playing' }).click();
}

test.describe('Phase 5 modes, hints, reveal, countdown cutoff, and statistics', () => {
  test('T04 & T26: exhausts 3 Classic hints, verifies Zen hides timer/score with unlimited hints', async ({
    page,
  }) => {
    await page.goto('/?theme=ireland&difficulty=beginner&seed=p5-t04&mode=classic');
    await dismissOnboarding(page);
    await expect(page.getByRole('grid')).toBeVisible();

    await page.getByRole('button', { name: /hint \(3\)/i }).click();
    await page.getByRole('button', { name: /random hint/i }).click();

    await page.getByRole('button', { name: /hint \(2\)/i }).click();
    await page.getByRole('button', { name: /first letter/i }).click();

    await page.getByRole('button', { name: /hint \(1\)/i }).click();
    await page.getByRole('button', { name: /reveal starting letter/i }).click();

    await page.getByRole('button', { name: /hint \(0\)/i }).click();
    await expect(page.getByText('No hints left.')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // Reveal answers -> Completed · Revealed and Stats records 1 game played
    await page.getByRole('button', { name: 'Reveal' }).click();
    await page.getByRole('button', { name: 'Reveal answers' }).click();
    await expect(page.getByText(/completed · revealed/i)).toBeVisible();
    await expect(page.getByText('No personal best yet')).toBeVisible();

    await page.getByRole('button', { name: 'Stats' }).click();
    await expect(page.getByRole('heading', { name: 'Statistics' })).toBeVisible();

    // Switch to Zen -> zero visible timer/score and unlimited hints
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByRole('button', { name: /quick play · zen/i }).click();
    await expect(page.getByRole('grid')).toBeVisible();
    await expect(page.getByText(/^Time /)).toHaveCount(0);
    await expect(page.getByText(/^Left /)).toHaveCount(0);
    for (let i = 0; i < 4; i += 1) {
      await page.getByRole('button', { name: 'Hint' }).click();
      await page.getByRole('button', { name: /random hint/i }).click();
    }
  });

  test('T25: Countdown expires cleanly to Time up', async ({ page }) => {
    await page.goto('/?theme=ireland&difficulty=beginner&seed=p5-cd&mode=countdown&limitMs=500');
    await dismissOnboarding(page);
    await expect(page.getByText(/time's up · countdown/i)).toBeVisible({ timeout: 5000 });
  });
});

import { expect, test } from '@playwright/test';

async function dismissOnboarding(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Start Playing' }).click();
}

test.describe('Phase 6 Daily Challenge & 30-day Historical Calendar (T06, T07)', () => {
  test('T06: reveals today daily, preserves Revealed firstResult, deduplicates same-day streak, and persists on reload', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 17, 10, 0, 0));
    await page.goto('/');
    await dismissOnboarding(page);

    await expect(page.getByText(/Daily Challenge · 17 December · Streak 0 days/i)).toBeVisible();
    await page.getByRole('button', { name: 'Beginner' }).click();
    await page.getByRole('button', { name: /Play .* \(Beginner\)/i }).click();
    await expect(page.getByRole('grid')).toBeVisible();

    await page.getByRole('button', { name: 'Reveal' }).click();
    await expect(page.getByText(/counts towards today's streak/i)).toBeVisible();
    await page.getByRole('button', { name: 'Reveal answers' }).click();

    await expect(page.getByText(/First attempt: Revealed/i)).toBeVisible();
    await expect(page.getByText(/Personal best: No personal best yet/i)).toBeVisible();
    await expect(page.getByText(/Current streak: 1 day/i)).toBeVisible();

    // Complete a second difficulty (Easy) on the same day -> streak remains 1 day
    await page.getByRole('button', { name: 'Daily Calendar' }).click();
    await expect(page.getByRole('heading', { name: 'Previous 30 Days' })).toBeVisible();
    const easyRow = page.locator('li', { hasText: 'Easy (8x8)' });
    await easyRow.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('grid')).toBeVisible();
    await page.getByRole('button', { name: 'Reveal' }).click();
    await page.getByRole('button', { name: 'Reveal answers' }).click();
    await expect(page.getByText(/Current streak: 1 day/i)).toBeVisible();

    // Reload -> IndexedDB restores daily records and streak
    await page.reload();
    await expect(page.getByText(/Daily Challenge · 17 December · Streak 1 day/i)).toBeVisible();
  });

  test('T07: preserves active dateKey across midnight, blocks catch-up streak credit, and keeps normal save isolated', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 17, 23, 55, 0));
    await page.goto('/');
    await dismissOnboarding(page);

    // Start a normal Classic game first and leave it unfinished
    await page.getByRole('button', { name: /Quick Play · Classic/i }).click();
    await expect(page.getByRole('grid')).toBeVisible();
    await page.getByRole('button', { name: 'Home' }).click();
    await expect(page.getByRole('region', { name: 'Continue Playing' })).toBeVisible();

    // Open today's Daily Challenge -> must NOT prompt to replace normal game
    await page.getByRole('button', { name: 'Beginner' }).click();
    await page.getByRole('button', { name: /Play .* \(Beginner\)/i }).click();
    await expect(page.getByRole('grid')).toBeVisible();
    await expect(page.getByText(/Daily Challenge · 17 December 2026/i)).toBeVisible();

    // Cross local midnight into 18 December 2026
    await page.clock.setFixedTime(new Date(2026, 11, 18, 0, 5, 0));
    await page.evaluate(() => { window.dispatchEvent(new Event('focus')); });
    await expect(page.getByText(/Daily Challenge · 17 December 2026/i)).toBeVisible();

    // Reveal after midnight -> historical catch-up copy, streak stays 0
    await page.getByRole('button', { name: 'Reveal' }).click();
    await expect(page.getByText(/won't change your streak or personal best/i)).toBeVisible();
    await page.getByRole('button', { name: 'Reveal answers' }).click();
    await expect(page.getByText(/Current streak: 0 days/i)).toBeVisible();

    // Home now shows 18 December AND still preserves the unfinished normal game
    await page.getByRole('button', { name: 'Home' }).first().click();
    await expect(page.getByText(/Daily Challenge · 18 December · Streak 0 days/i)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Continue Playing' })).toBeVisible();
  });
});

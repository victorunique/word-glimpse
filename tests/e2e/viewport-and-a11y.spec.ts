import { expect, test } from '@playwright/test';

const TDD_14_VIEWPORTS: readonly number[] = [
  320, 360, 375, 390, 430, 768, 820, 1024, 1180, 1280, 1366, 1440, 1920, 2560,
];
const BREAKPOINT_EDGES: readonly number[] = [379, 381, 699, 701, 839, 841, 979, 981];

test.describe('Phase 9 14-Viewport Matrix, Breakpoint Edges, and Accessibility (T12, T23, V02, V03)', () => {
  test('V02: zero horizontal page overflow across all 14 TDD viewports and breakpoint +/-1px on Home and Expert board', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => { errors.push(err.message); });
    page.on('console', (msg) => { if (msg.type() === 'error') { errors.push(msg.text()); } });

    await page.goto('/?theme=ireland&difficulty=expert&seed=p9-vp-matrix');
    await page.getByRole('button', { name: 'Start Playing' }).click();
    await expect(page.getByRole('grid')).toBeVisible();

    const widths = [...TDD_14_VIEWPORTS, ...BREAKPOINT_EDGES];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `Overflow at ${String(width)}px on Game page`).toBeLessThanOrEqual(1);
    }

    await page.getByRole('button', { name: 'Home' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const width of [320, 380, 700, 840, 980, 1440, 2560]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `Overflow at ${String(width)}px on Home page`).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });

  test('T12 & T23: verifies keyboard grid navigation, landmarks, Help & FAQ, and accessibility preferences', async ({
    page,
  }) => {
    await page.goto('/?theme=ireland&difficulty=beginner&seed=p9-a11y');
    await page.getByRole('button', { name: 'Start Playing' }).click();
    await expect(page.getByRole('grid')).toBeVisible();

    // Landmarks and live status region
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('[role="status"][aria-live="polite"]')).toBeVisible();

    // Keyboard grid navigation with Arrow keys + Enter + Escape
    const cell00 = page.locator('[data-cell="0-0"]');
    await cell00.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText(/Starts at/i)).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(page.getByText(/Starts at/i)).toHaveCount(0);

    // Open Settings -> enable Colour Assist & Reduced Motion -> open Help & FAQ
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByLabel(/Colour Assist/i).click();
    await page.getByLabel(/Reduced Motion/i).click();
    expect(await page.evaluate(() => document.documentElement.dataset['colourAssist'])).toBe('on');
    expect(await page.evaluate(() => document.documentElement.dataset['motion'])).toBe('reduced');

    await page.getByRole('button', { name: /Help & FAQ/i }).click();
    await expect(page.getByRole('heading', { name: 'Help & FAQ' })).toBeVisible();
    await expect(page.getByText('How do I select words on the grid?')).toBeVisible();
  });
});

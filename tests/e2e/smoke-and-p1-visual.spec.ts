import { expect, test } from '@playwright/test';

async function dismissOnboarding(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Start Playing' }).click();
}

test.describe('P1, P2 & P4 smoke, Sunburst Pop single theme, and 320px Expert', () => {
  test('loads cleanly with zero console errors and zero third-party network requests', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const externalRequests: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
        externalRequests.push(req.url());
      }
    });

    await page.goto('/');
    await dismissOnboarding(page);
    await expect(page.getByText(/Daily Challenge ·/i)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(externalRequests).toEqual([]);
  });

  test('renders unified Sunburst Pop theme with hero artwork and persists Text Size across reload', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);

    await expect(page.getByRole('button', { name: /switch to dark theme/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /switch to light theme/i })).toHaveCount(0);

    const heroArtwork = page.getByTestId('daily-hero-artwork');
    await expect(heroArtwork).toBeVisible();
    const box = await heroArtwork.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(100);
    expect(box?.height ?? 0).toBeGreaterThan(100);

    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Large', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large');
  });

  test('renders 320px Expert board with internal scroll, no page overflow, and retained start cell', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await dismissOnboarding(page);
    await page.getByRole('button', { name: 'Browse Themes' }).click();
    await page.getByRole('button', { name: /expert \(15×15\)/i }).click();
    await page.getByRole('button', { name: 'Start Classic Puzzle' }).click();

    await expect(page.getByRole('grid', { name: /15 by 15/i })).toBeVisible();

    const docOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(docOverflow).toBe(false);

    const boardViewport = page.getByTestId('board-scroll-viewport');
    const boardOverflows = await boardViewport.evaluate(
      (el) => el.scrollWidth > el.clientWidth,
    );
    expect(boardOverflows).toBe(true);

    await expect(page.getByRole('button', { name: 'Move' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Select' })).toBeVisible();

    await page.locator('[data-cell="0-0"]').click();
    await expect(page.getByText(/Starts at [A-Z] · Row 1, column 1/)).toBeVisible();

    await page.getByRole('button', { name: 'Select' }).click();
    await expect(page.getByText(/Starts at [A-Z] · Row 1, column 1/)).toBeVisible();
  });
});

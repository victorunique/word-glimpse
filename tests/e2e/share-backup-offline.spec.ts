import { expect, test } from '@playwright/test';

async function dismissOnboarding(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Start Playing' }).click();
}

test.describe('Phase 8 Share Links, Atomic Backup/Restore, and Offline PWA (T10, T11, T13, T20, T24)', () => {
  test('T11 & T24: opens shared puzzle URL in clean context with identical grid and rejects corrupt share URL safely', async ({
    page,
    browser,
  }) => {
    await page.goto('/?theme=ireland&difficulty=beginner&seed=p8-share-1&mode=classic');
    await dismissOnboarding(page);
    await expect(page.getByRole('grid')).toBeVisible();

    const senderGrid = await page.locator('[data-cell]').allTextContents();
    expect(senderGrid.length).toBe(36);

    // Build a valid shared puzzle token matching the sender's spec
    const shareUrl = await page.evaluate(() => {
      const payload = {
        kind: 'puzzle',
        schemaVersion: '1.0.0',
        source: 'builtin',
        themeIds: ['ireland'],
        difficulty: 'beginner',
        seed: 'p8-share-1',
        rulesVersion: '1.0.0',
        generatorVersion: '1.0.0',
        contentVersion: '1.0.0-c4',
      };
      const token = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return `/play#p=${token}`;
    });

    // Open in a clean recipient context -> identical 6x6 board, 0 sender progress
    const recipientCtx = await browser.newContext();
    const recipient = await recipientCtx.newPage();
    await recipient.goto(shareUrl);
    await dismissOnboarding(recipient);
    await expect(recipient.getByRole('grid')).toBeVisible();
    const recipientGrid = await recipient.locator('[data-cell]').allTextContents();
    expect(recipientGrid).toEqual(senderGrid);
    await expect(recipient.getByText('0 /')).toBeVisible();

    // T24: Corrupt share link shows clear error without crashing
    const badCtx = await browser.newContext();
    const badPage = await badCtx.newPage();
    await badPage.goto('/play#p=not-valid-token');
    await dismissOnboarding(badPage);
    await expect(badPage.getByText("This puzzle can't be opened.")).toBeVisible();

    await recipientCtx.close();
    await badCtx.close();
  });

  test('T10 & T13: verifies PWA manifest, precache-manifest.json, and Backup/Restore UI', async ({
    page,
    request,
  }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifestJson = (await manifestRes.json()) as { name: string; lang: string };
    expect(manifestJson.name).toBe('WordGlimpse');
    expect(manifestJson.lang).toBe('en-GB');

    const precacheRes = await request.get('/precache-manifest.json');
    expect(precacheRes.ok()).toBe(true);
    const precacheJson = (await precacheRes.json()) as { version: string; assets: string[] };
    expect(precacheJson.assets).toContain('/index.html');
    expect(precacheJson.assets).toContain('/manifest.webmanifest');

    await page.goto('/');
    await dismissOnboarding(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Offline Readiness' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Backup & Restore/i })).toBeVisible();
  });
});

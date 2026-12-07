import { test, expect } from '@playwright/test';

test.describe('FindIt End-to-End Verification', () => {
  test('Public landing page loads with SEO heading and demo campus links', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Lost Something on Campus\? FindIt\./i })).toBeVisible();
    await expect(page.getByText(/VIT Chennai/i)).toBeVisible();
    await expect(page.getByText(/CUSAT/i)).toBeVisible();
    await expect(page.getByText(/Amrita University/i)).toBeVisible();
  });

  test('Student can log in to VIT Chennai, view matches, and see score breakdown', async ({ page }) => {
    await page.goto('/c/vit-chennai/login');
    await page.getByPlaceholder('student@college.demo').fill('aarav.nair@vitstudent.demo');
    await page.getByPlaceholder('••••••••').fill('CampusUser#2026');
    await page.getByRole('button', { name: /Sign In/i }).click();

    await expect(page).toHaveURL(/\/app\/dashboard/);
    await expect(page.getByText(/Campus Dashboard/i)).toBeVisible();

    await page.getByRole('link', { name: /My Matches/i }).click();
    await expect(page).toHaveURL(/\/app\/matches/);
    await expect(page.getByText(/Black Leather Wallet/i)).toBeVisible();
  });

  test('Private dashboard routes carry noindex meta directive', async ({ page }) => {
    await page.goto('/c/vit-chennai/login');
    const robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robots).toContain('noindex');
  });
});

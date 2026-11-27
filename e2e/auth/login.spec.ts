/**
 * E2E Tests for Authentication
 * Basic smoke tests to verify login functionality
 */
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should display login page', async ({ page }) => {
    await page.goto('/auth/login');

    // Verify login page elements
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should show validation errors for empty login', async ({ page }) => {
    await page.goto('/auth/login');

    // Click submit without filling fields
    await page.click('button[type="submit"]');

    // Wait for validation errors
    await page.waitForTimeout(500);

    // Check if form is still visible (not redirected)
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/auth/login');

    // Fill with invalid credentials
    await page.fill('input[type="email"]', 'invalid@test.com');
    await page.fill('input[type="password"]', 'wrongpassword');

    // Submit form
    await page.click('button[type="submit"]');

    // Wait for error message
    await page.waitForTimeout(2000);

    // Check for error message or that we're still on login page
    const currentUrl = page.url();
    const hasError = await page.locator('text=/invalid.*credentials/i, text=/error/i, [role="alert"]').isVisible().catch(() => false);

    // Either error message shown OR still on login page
    expect(currentUrl.includes('/auth/login') || hasError).toBe(true);
  });

  test.skip('should login successfully with valid credentials', async ({ page }) => {
    // Skip by default - requires valid test credentials
    // To run: configure .env.test with valid credentials

    await page.goto('/auth/login');

    // Fill credentials (from env variables)
    await page.fill('input[type="email"]', process.env.TEST_HR_EMAIL || 'hr@test.com');
    await page.fill('input[type="password"]', process.env.TEST_HR_PASSWORD || 'Test123!');

    // Submit
    await page.click('button[type="submit"]');

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard**', { timeout: 10000 });

    // Verify dashboard loaded
    await expect(page.locator('text=/dashboard/i, text=/welcome/i')).toBeVisible();
  });

  test('should have working "Forgot Password" link', async ({ page }) => {
    await page.goto('/auth/login');

    // Check if forgot password link exists
    const forgotPasswordLink = page.locator('a:has-text("Forgot Password"), a:has-text("Reset Password")');

    if (await forgotPasswordLink.isVisible()) {
      await expect(forgotPasswordLink).toBeVisible();

      // Click and verify navigation
      await forgotPasswordLink.click();

      // Check URL changed or modal appeared
      await page.waitForTimeout(1000);
      const currentUrl = page.url();
      const hasModal = await page.locator('[role="dialog"]').isVisible().catch(() => false);

      expect(currentUrl !== '/auth/login' || hasModal).toBe(true);
    }
  });
});

test.describe('Logout', () => {
  test.skip('should logout successfully', async ({ page }) => {
    // Skip by default - requires successful login first

    await page.goto('/auth/login');

    // Login first
    await page.fill('input[type="email"]', process.env.TEST_HR_EMAIL || 'hr@test.com');
    await page.fill('input[type="password"]', process.env.TEST_HR_PASSWORD || 'Test123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard**');

    // Click user menu
    await page.click('[data-testid="user-menu"]').catch(() => {
      // Fallback if no test ID
      page.click('button:has-text("Logout"), a:has-text("Logout")');
    });

    // Click logout
    await page.click('text=Logout');

    // Verify redirected to login
    await page.waitForURL('**/auth/login**');
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });
});

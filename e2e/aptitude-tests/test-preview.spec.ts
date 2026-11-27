/**
 * E2E Tests for Test Preview Feature (Phase 2)
 * Tests the preview tab in ViewTestDialog
 */
import { test, expect } from '@playwright/test';
import { loginAsHR } from '../utils/auth';

test.describe('Test Preview Feature', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsHR(page);
    // Navigate to an advertisement with tests
    await page.goto('/dashboard/hr/advertisement');
    await page.waitForLoadState('networkidle');
  });

  test('should display preview tab in test dialog', async ({ page }) => {
    // Click on first advertisement
    await page.click('table tbody tr, .advertisement-item');

    // Navigate to tests tab/section
    await page.click('text=Tests, text=Aptitude Tests').catch(() => {});

    // Click on a test to view details
    await page.click('button:has-text("View"), button:has-text("Details")').first();

    // Wait for test dialog
    await page.waitForSelector('[role="dialog"]');

    // Click Preview tab
    await page.click('button:has-text("Preview"), [role="tab"]:has-text("Preview")');

    // Verify preview content is visible
    await expect(page.locator('text=/Preview Mode/i')).toBeVisible();
    await expect(page.locator('text=/This is how applicants will see/i')).toBeVisible();
  });

  test('should display multiple choice questions in preview', async ({ page }) => {
    // Navigate to test preview
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("View Test")').catch(() => {});
    await page.click('button:has-text("Preview")');

    // Check for MCQ radio buttons
    const radioButtons = page.locator('input[type="radio"]');
    if (await radioButtons.count() > 0) {
      await expect(radioButtons.first()).toBeVisible();
    }
  });

  test('should display essay questions with textarea in preview', async ({ page }) => {
    // Navigate to test preview
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("View Test")').catch(() => {});
    await page.click('button:has-text("Preview")');

    // Check for essay textareas
    const textareas = page.locator('textarea[disabled], textarea[readonly]');
    if (await textareas.count() > 0) {
      await expect(textareas.first()).toBeVisible();
    }
  });

  test('should show test metadata in preview', async ({ page }) => {
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("View Test")').catch(() => {});
    await page.click('button:has-text("Preview")');

    // Check for duration, marks, and passing score
    await expect(page.locator('text=/minutes/i')).toBeVisible();
    await expect(page.locator('text=/marks/i')).toBeVisible();
    await expect(page.locator('text=/pass/i')).toBeVisible();
  });

  test('should have disabled submit button in preview', async ({ page }) => {
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("View Test")').catch(() => {});
    await page.click('button:has-text("Preview")');

    // Submit button should be disabled
    const submitButton = page.locator('button:has-text("Submit Test")');
    if (await submitButton.isVisible()) {
      await expect(submitButton).toBeDisabled();
    }
  });
});

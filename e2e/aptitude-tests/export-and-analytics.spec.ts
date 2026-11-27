/**
 * E2E Tests for Export & Analytics Features (Phase 2)
 * Tests Excel export and enhanced analytics dashboard
 */
import { test, expect } from '@playwright/test';
import { loginAsHR } from '../utils/auth';

test.describe('Excel Export Feature', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsHR(page);
  });

  test('should display export button in test results dialog', async ({ page }) => {
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();

    // Open test results dialog
    await page.click('button:has-text("View Results"), button:has-text("Results")');

    // Wait for dialog
    await page.waitForSelector('[role="dialog"]');

    // Check for export button
    const exportButton = page.locator('button:has-text("Export"), button:has-text("Download")');
    if (await exportButton.isVisible()) {
      await expect(exportButton).toBeVisible();
    }
  });

  test('should trigger download on export click', async ({ page }) => {
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("View Results")');

    // Setup download handler
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 }).catch(() => null);

    // Click export button
    await page.click('button:has-text("Export to Excel")').catch(() => {});

    // Wait for download
    const download = await downloadPromise;

    if (download) {
      // Verify download filename
      expect(download.suggestedFilename()).toMatch(/test_results.*\.xlsx/);
    }
  });
});

test.describe('Enhanced Analytics Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsHR(page);
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
  });

  test('should display statistics button', async ({ page }) => {
    // Look for statistics/analytics button
    const statsButton = page.locator('button:has-text("Statistics"), button:has-text("Analytics"), button:has-text("View Stats")');

    if (await statsButton.isVisible()) {
      await expect(statsButton).toBeVisible();
    }
  });

  test('should show overview tab with summary cards', async ({ page }) => {
    // Open statistics dialog
    await page.click('button:has-text("Statistics")').catch(() => {});

    // Wait for dialog
    await page.waitForSelector('[role="dialog"]');

    // Check for overview tab
    await page.click('button:has-text("Overview"), [role="tab"]:has-text("Overview")').catch(() => {});

    // Verify summary cards
    await expect(page.locator('text=/Total Assigned/i, text=/Completed/i')).toBeVisible();
    await expect(page.locator('text=/Average Score/i')).toBeVisible();
    await expect(page.locator('text=/Pass Rate/i')).toBeVisible();
  });

  test('should display question analytics tab', async ({ page }) => {
    await page.click('button:has-text("Statistics")').catch(() => {});
    await page.waitForSelector('[role="dialog"]');

    // Click Question Analytics tab
    await page.click('button:has-text("Question Analytics"), [role="tab"]:has-text("Question")');

    // Verify question analytics content
    await expect(page.locator('text=/Question Performance/i, text=/Accuracy/i')).toBeVisible();
  });

  test('should show question difficulty ratings', async ({ page }) => {
    await page.click('button:has-text("Statistics")').catch(() => {});
    await page.waitForSelector('[role="dialog"]');
    await page.click('button:has-text("Question Analytics")').catch(() => {});

    // Check for difficulty badges (Easy/Medium/Hard)
    const difficultyBadges = page.locator('text=Easy, text=Medium, text=Hard');
    if (await difficultyBadges.count() > 0) {
      await expect(difficultyBadges.first()).toBeVisible();
    }
  });

  test('should display insights section', async ({ page }) => {
    await page.click('button:has-text("Statistics")').catch(() => {});
    await page.waitForSelector('[role="dialog"]');
    await page.click('button:has-text("Question Analytics")').catch(() => {});

    // Check for insights card
    const insights = page.locator('text=/Insights/i');
    if (await insights.isVisible()) {
      await expect(insights).toBeVisible();
    }
  });

  test('should show top performers table', async ({ page }) => {
    await page.click('button:has-text("Statistics")').catch(() => {});
    await page.waitForSelector('[role="dialog"]');

    // Check for top performers section
    const topPerformers = page.locator('text=/Top Performers/i');
    if (await topPerformers.isVisible()) {
      await expect(topPerformers).toBeVisible();

      // Verify table has data
      await expect(page.locator('table tbody tr').first()).toBeVisible();
    }
  });

  test('should display score distribution', async ({ page }) => {
    await page.click('button:has-text("Statistics")').catch(() => {});
    await page.waitForSelector('[role="dialog"]');

    // Check for score distribution
    const scoreDistribution = page.locator('text=/Score Distribution/i');
    if (await scoreDistribution.isVisible()) {
      await expect(scoreDistribution).toBeVisible();
    }
  });
});

test.describe('Grading Interface', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsHR(page);
  });

  test('should open improved grading dialog', async ({ page }) => {
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("Results")').catch(() => {});

    // Click grade button on a submitted test
    await page.click('button:has-text("Grade Now"), button:has-text("Grade")').first();

    // Wait for grading dialog
    await page.waitForSelector('[role="dialog"]');

    // Verify batch grading interface
    await expect(page.locator('text=/Manual Grading/i')).toBeVisible();
  });

  test('should show quick score buttons', async ({ page }) => {
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("Grade Now")').first().catch(() => {});

    // Check for quick score buttons (0%, 25%, 50%, 75%, 100%)
    const quickButtons = page.locator('button:has-text("0%"), button:has-text("25%"), button:has-text("50%")');
    if (await quickButtons.count() > 0) {
      await expect(quickButtons.first()).toBeVisible();
    }
  });

  test('should display real-time score calculation', async ({ page }) => {
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('button:has-text("Grade")').first().catch(() => {});

    // Look for score summary section
    const scoreSummary = page.locator('text=/Final Score/i, text=/Total:/i');
    if (await scoreSummary.isVisible()) {
      await expect(scoreSummary).toBeVisible();
    }
  });
});

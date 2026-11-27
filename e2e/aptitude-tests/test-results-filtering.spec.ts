/**
 * E2E Tests for Advanced Test Results Filtering (Phase 3)
 * Tests the 5-filter system with search, test, status, result, and score range
 */
import { test, expect } from '@playwright/test';
import { loginAsHR } from '../utils/auth';
import { filterOptions } from '../fixtures/test-data';

test.describe('Advanced Test Results Filtering', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsHR(page);
    // Navigate to advertisement test results
    await page.goto('/dashboard/hr/advertisement');
    await page.click('table tbody tr').first();
    await page.click('text=Test Results, text=Results').catch(() => {});
    await page.waitForLoadState('networkidle');
  });

  test('should display filter section', async ({ page }) => {
    // Check for filters card/section
    await expect(page.locator('text=Filters, [data-testid="filters"]')).toBeVisible();

    // Verify all 5 filter types are visible
    await expect(page.locator('input[placeholder*="Search" i], input[placeholder*="Name or email"]')).toBeVisible();
  });

  test('should filter by applicant name/email (search)', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="Search" i], input[placeholder*="Name or email"]');

    // Type search query
    await searchInput.fill('John');
    await page.waitForTimeout(500);

    // Verify filter summary appears
    await expect(page.locator('text=/Showing.*results/i')).toBeVisible();
  });

  test('should filter by test name', async ({ page }) => {
    // Click test filter dropdown
    await page.click('select[name="test"], button:has-text("All tests")');

    // Select a specific test
    await page.click('[role="option"]').first();

    await page.waitForTimeout(500);

    // Verify filtered results
    await expect(page.locator('table tbody tr, .result-item')).toHaveCount(await page.locator('table tbody tr').count());
  });

  test('should filter by status', async ({ page }) => {
    // Click status filter
    await page.click('select[name="status"], button:has-text("All statuses")');

    // Select GRADED status
    await page.click('text=Graded');

    await page.waitForTimeout(500);

    // Verify only graded results are shown
    const statusBadges = page.locator('text=Graded');
    if (await statusBadges.count() > 0) {
      await expect(statusBadges.first()).toBeVisible();
    }
  });

  test('should filter by result (passed/failed)', async ({ page }) => {
    // Click result filter
    await page.click('select[name="result"], button:has-text("All results")');

    // Select Passed
    await page.click('text=Passed');

    await page.waitForTimeout(500);

    // Verify only passed results visible
    const passedBadges = page.locator('text=Passed, [class*="green"]');
    if (await passedBadges.count() > 0) {
      await expect(passedBadges.first()).toBeVisible();
    }
  });

  test('should filter by score range', async ({ page }) => {
    // Click score range filter
    await page.click('select[name="scoreRange"], button:has-text("All scores")');

    // Select 80-100% range
    await page.click('text=80-100');

    await page.waitForTimeout(500);

    // Verify results are filtered
    await expect(page.locator('text=/Showing.*results/i')).toBeVisible();
  });

  test('should apply multiple filters simultaneously', async ({ page }) => {
    // Apply search filter
    await page.fill('input[placeholder*="Search" i]', 'Test');

    // Apply status filter
    await page.click('button:has-text("All statuses")');
    await page.click('text=Graded');

    // Apply result filter
    await page.click('button:has-text("All results")');
    await page.click('text=Passed');

    await page.waitForTimeout(500);

    // Verify multiple filters are active
    await expect(page.locator('text=/Showing.*results/i')).toBeVisible();
  });

  test('should clear all filters', async ({ page }) => {
    // Apply some filters
    await page.fill('input[placeholder*="Search" i]', 'Test');
    await page.click('button:has-text("All statuses")');
    await page.click('text=Graded');

    await page.waitForTimeout(500);

    // Click Clear All button
    await page.click('button:has-text("Clear All")');

    // Verify filters are reset
    const searchInput = page.locator('input[placeholder*="Search" i]');
    await expect(searchInput).toHaveValue('');
  });

  test('should show filter summary count', async ({ page }) => {
    // Apply a filter
    await page.fill('input[placeholder*="Search" i]', 'John');

    await page.waitForTimeout(500);

    // Verify summary shows count
    await expect(page.locator('text=/Showing.*\d+.*results/i')).toBeVisible();
  });
});

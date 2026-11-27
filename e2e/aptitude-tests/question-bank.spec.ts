/**
 * E2E Tests for Question Bank Management
 * Tests CRUD operations, filtering, and bulk upload
 */
import { test, expect } from '@playwright/test';
import { loginAsHR } from '../utils/auth';
import { sampleQuestions, filterOptions } from '../fixtures/test-data';

test.describe('Question Bank Management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsHR(page);
    await page.goto('/dashboard/hr/question-bank');
    await page.waitForLoadState('networkidle');
  });

  test('should display question bank page', async ({ page }) => {
    // Check page title
    await expect(page.locator('h1, h2').filter({ hasText: /question bank/i })).toBeVisible();

    // Check create button exists
    await expect(page.locator('button:has-text("Add Question"), button:has-text("Create Question")')).toBeVisible();
  });

  test('should create a new multiple choice question', async ({ page }) => {
    // Click create button
    await page.click('button:has-text("Add Question"), button:has-text("Create Question")');

    // Wait for dialog/modal
    await page.waitForSelector('[role="dialog"], .modal, .dialog', { timeout: 5000 });

    // Fill question details
    await page.fill('textarea[name="questionText"], input[name="questionText"], textarea[placeholder*="question"]',
      sampleQuestions.multipleChoice.questionText);

    // Select question type
    await page.click('select[name="questionType"], button:has-text("Select type")');
    await page.click('text=Multiple Choice');

    // Select category
    await page.click('select[name="category"], button:has-text("Select category")');
    await page.click('text=Technical');

    // Add difficulty level (Phase 3 feature)
    const difficultySelector = await page.locator('select[name="difficulty_level"], button:has-text("Select difficulty")');
    if (await difficultySelector.isVisible()) {
      await difficultySelector.click();
      await page.click('text=Medium');
    }

    // Fill marks
    await page.fill('input[name="marks"]', sampleQuestions.multipleChoice.marks.toString());

    // Add options
    for (const option of sampleQuestions.multipleChoice.options) {
      await page.click('button:has-text("Add Option")');
      await page.fill(`input[name="option-key"]`, option.key);
      await page.fill(`input[name="option-text"]`, option.text);
    }

    // Set correct answer
    await page.fill('input[name="correctAnswer"], select[name="correctAnswer"]', sampleQuestions.multipleChoice.correctAnswer);

    // Submit
    await page.click('button[type="submit"]:has-text("Create"), button:has-text("Save")');

    // Wait for success message
    await expect(page.locator('text=/question.*created/i, text=/success/i')).toBeVisible({ timeout: 10000 });
  });

  test('should filter questions by type', async ({ page }) => {
    // Wait for questions to load
    await page.waitForSelector('table, .question-list', { timeout: 10000 });

    // Open filter/select for question type
    await page.click('select[name="questionType"], button:has-text("Filter"), button:has-text("Type")');

    // Select Multiple Choice
    await page.click('text=Multiple Choice');

    // Wait for filtered results
    await page.waitForTimeout(1000);

    // Verify filter is applied (check if MCQ badge/label is visible)
    await expect(page.locator('text=Multiple Choice, text=MCQ').first()).toBeVisible();
  });

  test('should filter questions by difficulty (Phase 3 feature)', async ({ page }) => {
    // Check if difficulty filter exists
    const difficultyFilter = page.locator('select[name="difficulty"], button:has-text("Difficulty")');

    if (await difficultyFilter.isVisible()) {
      await difficultyFilter.click();
      await page.click('text=Medium');

      await page.waitForTimeout(1000);

      // Verify medium difficulty questions are shown
      await expect(page.locator('text=Medium').first()).toBeVisible();
    }
  });

  test('should search questions by text', async ({ page }) => {
    // Find search input
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="Search" i]');

    if (await searchInput.isVisible()) {
      await searchInput.fill('algorithm');

      await page.waitForTimeout(1000);

      // Verify search results
      await expect(page.locator('text=/algorithm/i')).toBeVisible();
    }
  });

  test('should edit an existing question', async ({ page }) => {
    // Wait for questions table
    await page.waitForSelector('table tbody tr, .question-item', { timeout: 10000 });

    // Click edit button on first question
    await page.click('button:has-text("Edit"), [aria-label="Edit"]');

    // Wait for edit dialog
    await page.waitForSelector('[role="dialog"]');

    // Modify question text
    const textarea = page.locator('textarea[name="questionText"]');
    await textarea.fill('Updated question text');

    // Save changes
    await page.click('button[type="submit"]:has-text("Update"), button:has-text("Save")');

    // Verify success
    await expect(page.locator('text=/updated/i, text=/success/i')).toBeVisible({ timeout: 10000 });
  });

  test('should delete a question', async ({ page }) => {
    // Wait for questions
    await page.waitForSelector('table tbody tr', { timeout: 10000 });

    // Click delete button
    await page.click('button:has-text("Delete"), [aria-label="Delete"]');

    // Confirm deletion in confirmation dialog
    page.on('dialog', dialog => dialog.accept());

    // Alternative: click confirm button if modal appears
    await page.click('button:has-text("Confirm"), button:has-text("Delete")').catch(() => {});

    // Verify deletion
    await expect(page.locator('text=/deleted/i, text=/removed/i')).toBeVisible({ timeout: 10000 });
  });
});

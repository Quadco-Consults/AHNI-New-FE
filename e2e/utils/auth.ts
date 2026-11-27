/**
 * Authentication Utilities for E2E Tests
 */
import { Page } from '@playwright/test';
import { testUsers } from '../fixtures/test-data';

export async function loginAsHR(page: Page) {
  await page.goto('/auth/login');

  // Wait for login page to load
  await page.waitForSelector('input[type="email"]');

  // Fill in credentials
  await page.fill('input[type="email"]', testUsers.hrManager.email);
  await page.fill('input[type="password"]', testUsers.hrManager.password);

  // Click login button
  await page.click('button[type="submit"]');

  // Wait for navigation to dashboard
  await page.waitForURL('**/dashboard**');

  // Wait for dashboard to load
  await page.waitForLoadState('networkidle');
}

export async function loginAsApplicant(page: Page) {
  await page.goto('/auth/login');

  await page.waitForSelector('input[type="email"]');

  await page.fill('input[type="email"]', testUsers.applicant.email);
  await page.fill('input[type="password"]', testUsers.applicant.password);

  await page.click('button[type="submit"]');

  await page.waitForURL('**/dashboard**');
  await page.waitForLoadState('networkidle');
}

export async function logout(page: Page) {
  // Click user menu
  await page.click('[data-testid="user-menu"]', { timeout: 5000 }).catch(() => {
    // Fallback if no test ID
    page.click('button:has-text("Logout")').catch(() => {});
  });

  // Click logout
  await page.click('text=Logout');

  // Wait for redirect to login
  await page.waitForURL('**/auth/login**');
}

export async function ensureLoggedOut(page: Page) {
  // Check if already on login page
  if (page.url().includes('/auth/login')) {
    return;
  }

  try {
    await logout(page);
  } catch (error) {
    // Already logged out or error - navigate to login
    await page.goto('/auth/login');
  }
}

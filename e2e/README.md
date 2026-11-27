# E2E Testing with Playwright

Automated end-to-end tests for Ahni ERP Aptitude Test System.

## 🚀 Quick Start

### Installation
```bash
npm install
npx playwright install
```

### Running Tests
```bash
# Run all tests
npm test

# Run tests in UI mode (recommended for development)
npm run test:ui

# Run tests in headed mode (see browser)
npm run test:headed

# Debug tests
npm run test:debug

# Run specific test file
npx playwright test e2e/aptitude-tests/question-bank.spec.ts

# Run tests matching a pattern
npx playwright test -g "should filter"
```

### View Test Reports
```bash
npm run test:report
```

## 📁 Test Structure

```
e2e/
├── auth/                    # Authentication tests
├── aptitude-tests/          # Aptitude test feature tests
│   ├── question-bank.spec.ts
│   ├── test-preview.spec.ts
│   ├── test-results-filtering.spec.ts
│   └── export-and-analytics.spec.ts
├── fixtures/                # Test data fixtures
│   └── test-data.ts
└── utils/                   # Utility functions
    └── auth.ts
```

## 🧪 Test Coverage

### Phase 1: Critical Fixes
- ✅ Enhanced test result detail view
- ✅ Improved manual grading interface

### Phase 2: High Priority Features
- ✅ Excel/CSV export functionality
- ✅ Test preview feature
- ✅ Enhanced analytics dashboard
- ✅ Email notifications

### Phase 3: Enhanced Features
- ✅ Advanced filtering (5 filter types)
- ✅ Question bank tags & difficulty levels
- ✅ Question randomization
- ✅ Applicant comparison views
- ✅ Version history

## 🎯 Test Scenarios

### Question Bank Management
- Create questions (MCQ, True/False, Essay, Short Answer)
- Filter by type, category, difficulty
- Search questions by text
- Edit and delete questions
- Bulk upload from CSV/Excel

### Test Preview
- View test as applicants see it
- Verify all question types display correctly
- Check test metadata (duration, marks, passing score)
- Confirm submit button is disabled

### Advanced Filtering
- Search by applicant name/email
- Filter by test name
- Filter by status (Pending, In Progress, Submitted, Graded)
- Filter by result (Passed/Failed)
- Filter by score range (0-40%, 40-60%, 60-80%, 80-100%)
- Clear all filters
- Multiple simultaneous filters

### Export & Analytics
- Export test results to Excel
- View overview statistics (total, completed, avg score, pass rate)
- View question-level analytics
- Check difficulty ratings (Easy/Medium/Hard)
- View top performers
- See score distribution
- Read AI-powered insights

### Grading Interface
- Batch grading (all questions at once)
- Quick score buttons (0%, 25%, 50%, 75%, 100%)
- Real-time score calculation
- Pass/Fail status indicator

## 🔧 Configuration

### Environment Variables
Copy `.env.test.example` to `.env.test` and configure:
```bash
PLAYWRIGHT_TEST_BASE_URL=http://localhost:3000
TEST_HR_EMAIL=hr@test.com
TEST_HR_PASSWORD=Test123!
```

### Browser Configuration
Playwright runs tests on:
- ✅ Chromium (Chrome/Edge)
- ✅ Firefox
- ✅ WebKit (Safari)
- ✅ Mobile Chrome
- ✅ Mobile Safari

## 📊 CI/CD Integration

Tests run automatically on GitHub Actions:
- ✅ On push to main/dev branches
- ✅ On pull requests
- ✅ Parallel execution (4 shards)
- ✅ Automatic report generation
- ✅ Video recording on failure

## 🐛 Debugging

### Debug Mode
```bash
npm run test:debug
```

### Headed Mode (see browser)
```bash
npm run test:headed
```

### UI Mode (interactive)
```bash
npm run test:ui
```

### Playwright Inspector
```bash
PWDEBUG=1 npm test
```

### Screenshots & Videos
- Screenshots: Captured on failure
- Videos: Recorded on failure
- Located in: `test-results/`

## 📝 Writing Tests

### Example Test
```typescript
import { test, expect } from '@playwright/test';
import { loginAsHR } from '../utils/auth';

test.describe('Feature Name', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsHR(page);
    await page.goto('/dashboard/hr/feature');
  });

  test('should do something', async ({ page }) => {
    // Arrange
    await page.click('button:has-text("Action")');

    // Act
    await page.fill('input[name="field"]', 'value');
    await page.click('button[type="submit"]');

    // Assert
    await expect(page.locator('text=Success')).toBeVisible();
  });
});
```

### Best Practices
1. Use meaningful test descriptions
2. Follow AAA pattern (Arrange-Act-Assert)
3. Use page object model for complex pages
4. Avoid hardcoded waits (use `waitForSelector`)
5. Clean up test data after tests
6. Use fixtures for reusable test data
7. Add comments for complex assertions

## 🔍 Selectors

### Recommended Priority
1. `data-testid` attributes
2. Semantic roles (`role="button"`)
3. Text content (`:has-text("Save")`)
4. CSS selectors (last resort)

### Examples
```typescript
// Good
await page.click('[data-testid="submit-button"]');
await page.click('button:has-text("Save")');

// Acceptable
await page.click('input[name="email"]');

// Avoid
await page.click('.btn.btn-primary.submit-btn');
```

## 📈 Performance

### Parallel Execution
Tests run in parallel by default. Configure in `playwright.config.ts`:
```typescript
workers: process.env.CI ? 1 : undefined
```

### Test Timeouts
- Default test timeout: 30s
- Adjust in config if needed

### Retries
- CI: 2 retries
- Local: 0 retries

## 🆘 Troubleshooting

### Tests Hanging
- Check if dev server is running
- Verify network conditions
- Increase timeout values

### Flaky Tests
- Add explicit waits
- Use `waitForLoadState('networkidle')`
- Check for race conditions

### Selector Not Found
- Inspect page with Playwright Inspector
- Verify element exists when expected
- Check for dynamic content loading

## 📚 Resources

- [Playwright Documentation](https://playwright.dev/)
- [Best Practices](https://playwright.dev/docs/best-practices)
- [API Reference](https://playwright.dev/docs/api/class-playwright)
- [Debugging Guide](https://playwright.dev/docs/debug)

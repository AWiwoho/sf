# Dify Playwright QA Suite

> Pure **Playwright Test** automation suite for verifying Dify end-to-end functionality.  
> This suite lives entirely in `playwright/` and is independent of the existing `e2e/` Cucumber suite.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Folder Structure](#folder-structure)
- [Running Tests](#running-tests)
- [Reporting](#reporting)
- [Writing New Tests](#writing-new-tests)
- [CI Integration](#ci-integration)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | `>= 20` |
| npm | `>= 10` |
| Dify running locally | Frontend on `:3000`, API on `:5001` |

---

## Quick Start

```bash
# 1. Enter the playwright directory
cd playwright

# 2. Install npm dependencies
npm install

# 3. Install Playwright Chromium browser + OS dependencies
npm run install-browsers

# 4. Copy environment template and fill in your values
cp .env.example .env
# Edit .env with your admin email and password

# 5. Run all tests (headless)
npm test
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PLAYWRIGHT_BASE_URL` | `http://localhost:3000` | Dify frontend URL |
| `PLAYWRIGHT_API_URL` | `http://localhost:5001` | Dify backend API URL |
| `PLAYWRIGHT_ADMIN_EMAIL` | `admin@example.com` | Admin account email |
| `PLAYWRIGHT_ADMIN_PASSWORD` | — | Admin account password |

Copy `.env.example` → `.env` and set the values. **Never commit `.env`.**

---

## Folder Structure

```
playwright/
├── .env.example              # Environment variable template
├── .gitignore
├── package.json              # npm scripts and dependencies
├── playwright.config.ts      # Playwright configuration (browsers, reporters)
├── tsconfig.json             # TypeScript configuration
├── global-setup.spec.ts      # Authenticates once and saves storage state
│
├── pages/                    # Page Object Model
│   ├── base.page.ts
│   ├── auth/
│   │   └── login.page.ts
│   ├── apps/
│   │   ├── apps-list.page.ts
│   │   └── app-editor.page.ts
│   ├── datasets/
│   │   └── datasets.page.ts
│   └── settings/
│       └── workspace.page.ts
│
├── fixtures/                 # Shared Playwright test fixtures
│   ├── auth.fixture.ts       # Re-exports `test` with authenticatedPage
│   └── app.fixture.ts        # Creates/destroys a test app per-test
│
├── utils/                    # Shared utilities
│   ├── env.ts                # Typed env var helpers
│   └── api-client.ts         # Thin Dify API client for data setup/teardown
│
└── tests/                    # Test specifications
    ├── auth/
    │   └── login.spec.ts
    ├── apps/
    │   ├── create-app.spec.ts
    │   ├── manage-app.spec.ts
    │   └── workflow-run.spec.ts
    ├── datasets/
    │   ├── create-dataset.spec.ts
    │   └── upload-document.spec.ts
    ├── settings/
    │   └── workspace-settings.spec.ts
    └── smoke/
        └── smoke.spec.ts
```

---

## Running Tests

```bash
# All tests (headless Chromium)
npm test

# All tests with a visible browser window
npm run test:headed

# Interactive Playwright UI mode (great for debugging)
npm run test:ui

# Pause on every step (step-through debugging)
npm run test:debug

# Filter by tag (using --grep)
npm run test:smoke         # @smoke tests only
npm run test:auth          # @auth tests only
npm run test:apps          # @apps tests only
npm run test:datasets      # @datasets tests only
npm run test:settings      # @settings tests only

# Open the last HTML report
npm run test:report

# Type check without running tests
npm run type-check
```

### Playwright Projects

| Project | Auth | Tests |
|---------|------|-------|
| `setup` | None | Runs `global-setup.spec.ts` to save `.auth/admin.json` |
| `chromium-unauthenticated` | None | `auth/login.spec.ts`, `smoke/smoke.spec.ts` (unauthenticated section) |
| `chromium` | Admin session | Everything else (apps, datasets, settings) |

---

## Reporting

After a test run, reports are written to `playwright-report/`:

| File | Description |
|------|-------------|
| `playwright-report/index.html` | Interactive HTML report — open in browser |
| `playwright-report/results.json` | JSON report for CI parsing |
| `test-results/` | Screenshots, videos, and traces for failed tests |

```bash
# Open the HTML report
npm run test:report
```

Failures automatically capture:
- **Screenshot** at the moment of failure
- **Video** recording of the test run
- **Playwright trace** for timeline debugging (open with `npx playwright show-trace`)

---

## Writing New Tests

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full guide.

**Minimal example:**

```typescript
// tests/my-feature/my-feature.spec.ts
import { expect, test } from '@playwright/test'

test.describe('My Feature @my-tag', () => {
  test('should do something @smoke', async ({ page }) => {
    await page.goto('/apps')
    await expect(page).toHaveURL(/\/apps/)
  })
})
```

---

## CI Integration

Add these steps to your CI pipeline (GitHub Actions example):

```yaml
- name: Install Node dependencies
  run: npm ci
  working-directory: playwright

- name: Install Playwright browsers
  run: npm run install-browsers
  working-directory: playwright

- name: Run Playwright tests
  run: npm test
  working-directory: playwright
  env:
    PLAYWRIGHT_BASE_URL: http://localhost:3000
    PLAYWRIGHT_API_URL: http://localhost:5001
    PLAYWRIGHT_ADMIN_EMAIL: ${{ secrets.E2E_ADMIN_EMAIL }}
    PLAYWRIGHT_ADMIN_PASSWORD: ${{ secrets.E2E_ADMIN_PASSWORD }}

- name: Upload report
  uses: actions/upload-artifact@v4
  if: always()
  with:
    name: playwright-report
    path: playwright/playwright-report/
```

---

## Troubleshooting

### `Error: storageState file not found (.auth/admin.json)`
Run the `setup` project first: `npx playwright test --project=setup`

### `net::ERR_CONNECTION_REFUSED`
Make sure Dify is running. Check `.env` has the correct `PLAYWRIGHT_BASE_URL`.

### Authentication fails
Verify `PLAYWRIGHT_ADMIN_EMAIL` and `PLAYWRIGHT_ADMIN_PASSWORD` in `.env` match the account you created during Dify setup.

### Tests flake with timeouts
- Default timeout is **60 s** per test, **15 s** per assertion.
- For slow machines, raise `timeout` in `playwright.config.ts`.
- Run with `--headed` and `--debug` to watch what's happening.

### Browser binary missing
```bash
npm run install-browsers
```

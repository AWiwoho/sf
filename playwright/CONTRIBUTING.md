# Contributing to the Dify Playwright QA Suite

This guide covers conventions, patterns, and rules for writing tests in this suite.
Before writing anything, read the existing tests to understand the established style.

---

## Table of Contents

- [Tooling](#tooling)
- [Test File Conventions](#test-file-conventions)
- [Locator Strategy](#locator-strategy)
- [Assertions](#assertions)
- [Page Object Model](#page-object-model)
- [Fixtures](#fixtures)
- [Tagging](#tagging)
- [What to Avoid](#what-to-avoid)
- [Checklist Before Committing](#checklist-before-committing)

---

## Tooling

| Tool | Purpose |
|------|---------|
| `@playwright/test` | Test runner, assertions, browser automation |
| TypeScript (strict) | All test and page files must be typed |
| `dotenv` | Environment variable loading |

---

## Test File Conventions

1. **Location**: `tests/<feature-area>/<name>.spec.ts`
2. **One `describe` block per spec file** covering a single user workflow.
3. **One concern per test** — each `test()` body tests one observable outcome.
4. **Timestamped names** for any resource created by a test to avoid collisions:
   ```ts
   const name = `PW My Test ${Date.now()}`
   ```
5. **Self-contained tests** — never rely on state from another test. Use `beforeEach` to set up preconditions.

---

## Locator Strategy

Follow this priority order (Playwright best practices):

| Priority | Locator | Example |
|----------|---------|---------|
| 1 | `getByRole` | `page.getByRole('button', { name: 'Create' })` |
| 2 | `getByLabel` | `page.getByLabel('Email')` |
| 3 | `getByPlaceholder` | `page.getByPlaceholder('Give your app a name')` |
| 4 | `getByText` | `page.getByText('Orchestrate')` |
| 5 | `getByTestId` | `page.getByTestId('workflow-canvas')` |

❌ **Avoid** raw CSS selectors (`.my-class`) or XPath — they break when the DOM changes.  
❌ **Avoid** `nth-child`, positional locators unless there is no alternative.

---

## Assertions

Always use Playwright's **web-first assertions** from `@playwright/test`:

```ts
import { expect } from '@playwright/test'

// ✅ Good — auto-waits and retries
await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()
await expect(page).toHaveURL(/\/apps/)
await expect(page.getByText('Success')).toBeVisible()

// ❌ Avoid — no auto-waiting
const el = await page.$('.save-btn')
expect(el).toBeTruthy()
```

For longer operations (publish, indexing), pass an explicit timeout:
```ts
await expect(page.getByText(/published/i)).toBeVisible({ timeout: 30_000 })
```

**Never use** `page.waitForTimeout()` — use locator actions or retrying assertions instead.

---

## Page Object Model

All UI interactions belong in page objects under `pages/`. Tests use page objects; they do not contain raw Playwright API calls (except for assertions via `expect`).

### Structure

```
pages/
├── base.page.ts            # BasePage with shared helpers
├── auth/login.page.ts
├── apps/apps-list.page.ts
├── apps/app-editor.page.ts
├── datasets/datasets.page.ts
└── settings/workspace.page.ts
```

### Rules

- **Extend `BasePage`** for every new page object.
- **Expose locators as class properties** so tests can pass them to `expect()`.
- **Methods describe user actions**, not DOM operations:
  ```ts
  // ✅ Good
  async createApp(type: string) { ... }

  // ❌ Bad
  async clickButtonWithClassXyz() { ... }
  ```
- Keep page objects **stateless** — no instance variables that accumulate between tests.

---

## Fixtures

Use fixtures in `fixtures/` to share setup/teardown logic:

| Fixture | When to use |
|---------|-------------|
| `auth.fixture.ts` | Provides `authenticatedPage` — use when you need a clear named fixture |
| `app.fixture.ts` | Provides `createdApp` — creates an app via API and cleans it up after the test |

Import from fixtures, not from `@playwright/test` directly, when a fixture is relevant:

```ts
// Authenticated test with automatic app cleanup
import { test, expect } from '../../fixtures/app.fixture.js'

test('should do something with a pre-created app', async ({ page, createdApp }) => {
  await page.goto(`/app/${createdApp.id}/workflow`)
  // ...
})
```

---

## Tagging

Tag every test with at least one capability tag on the `test.describe` or `test` call:

| Tag | Meaning |
|-----|---------|
| `@smoke` | Must pass for the app to be considered healthy |
| `@auth` | Authentication flows |
| `@apps` | App creation, management, editor |
| `@datasets` | Knowledge base / dataset flows |
| `@settings` | Account and workspace settings |

Tags go in the test/describe name string:

```ts
test.describe('Create Dataset @datasets', () => {
  test('should create an empty dataset @smoke', async ({ page }) => { ... })
})
```

Run by tag:
```bash
npx playwright test --grep "@smoke"
npx playwright test --grep "@apps"
```

---

## What to Avoid

| ❌ Anti-pattern | ✅ Alternative |
|----------------|--------------|
| `waitForTimeout(2000)` | Use retrying assertions or locator actions |
| CSS/XPath selectors | User-facing locators (`getByRole`, `getByLabel`) |
| Hardcoded app names | `\`PW Name ${Date.now()}\`` |
| Shared mutable state between tests | `beforeEach` setup + per-test cleanup |
| `any` types in TypeScript | Explicit types |
| Skipping cleanup on failure | Use fixtures or `try/finally` blocks |
| Asserting on implementation details | Assert user-visible outcomes |

---

## Checklist Before Committing

- [ ] Test runs green locally: `npm test`
- [ ] TypeScript passes: `npm run type-check`
- [ ] Test name is descriptive and includes a tag
- [ ] No hardcoded delays (`waitForTimeout`)
- [ ] Locators are user-facing (role, label, placeholder)
- [ ] Resources created in the test are cleaned up
- [ ] `TEST_CASES.md` updated with the new test

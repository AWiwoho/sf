# Dify Playwright — Test Case Registry

> Living document listing every test scenario in the suite.
> Update this file whenever you add, modify, or remove a test.

Legend: ✅ Active · ⏸ Skipped · 🚧 Work in progress

---

## 🔐 Authentication (`tests/auth/login.spec.ts`)

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 1 | Should redirect to apps console after valid sign-in | `@auth @smoke` | ✅ |
| 2 | Should show error message for wrong password | `@auth` | ✅ |
| 3 | Should show error message for non-existent email | `@auth` | ✅ |
| 4 | Should keep sign-in button disabled when form is empty | `@auth` | ✅ |
| 5 | Should sign out and redirect to sign-in page | `@auth` | ✅ |

---

## 🚀 Smoke Tests (`tests/smoke/smoke.spec.ts`)

### Unauthenticated Access

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 6 | Unauthenticated user visiting /apps redirected to sign-in | `@smoke` | ✅ |
| 7 | Unauthenticated user visiting / lands on sign-in | `@smoke` | ✅ |
| 8 | Unauthenticated user visiting /datasets is redirected | `@smoke` | ✅ |
| 9 | Sign-in page renders email and password fields | `@smoke` | ✅ |
| 10 | Sign-in page has a non-empty title | `@smoke` | ✅ |

### Authenticated Entry

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 11 | Authenticated user sees the apps console | `@smoke` | ✅ |
| 12 | Authenticated user sees the Knowledge Base link | `@smoke` | ✅ |
| 13 | Authenticated user sees the Tools link | `@smoke` | ✅ |

---

## 🤖 Apps — Create (`tests/apps/create-app.spec.ts`)

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 14 | Create a Chatbot app → open configuration | `@apps @smoke` | ✅ |
| 15 | Create a Workflow app → open workflow editor | `@apps @smoke` | ✅ |
| 16 | Create an Agent app → open configuration | `@apps` | ✅ |
| 17 | Create a Chatflow app → open workflow editor | `@apps` | ✅ |
| 18 | Create a Text Generator app → open configuration | `@apps` | ✅ |
| 19 | Create button disabled when app name is empty | `@apps` | ✅ |
| 20 | Cancel creation returns to apps list | `@apps` | ✅ |

---

## 🛠 Apps — Manage (`tests/apps/manage-app.spec.ts`)

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 21 | Duplicate an existing app | `@apps` | ✅ |
| 22 | Delete an app and remove from list | `@apps` | ✅ |
| 23 | Export an app as a DSL `.yml` file | `@apps` | ✅ |
| 24 | Open share dialog for a chatbot app | `@apps` | ✅ |
| 25 | Publish a chatbot app | `@apps` | ✅ |

---

## ⚙️ Apps — Workflow Run (`tests/apps/workflow-run.spec.ts`)

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 26 | Publish and run a blank workflow app | `@apps @smoke` | ✅ |
| 27 | Workflow canvas shows Start and End nodes | `@apps` | ✅ |

---

## 📚 Datasets — Create (`tests/datasets/create-dataset.spec.ts`)

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 28 | Create empty dataset → redirect to documents list | `@datasets @smoke` | ✅ |
| 29 | Cancel dataset creation stays on list | `@datasets` | ✅ |
| 30 | Datasets page shows the Create button | `@datasets @smoke` | ✅ |

---

## 📄 Datasets — Upload Document (`tests/datasets/upload-document.spec.ts`)

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 31 | Upload a plain-text document | `@datasets` | ✅ |
| 32 | Upload multiple documents | `@datasets` | ✅ |

---

## ⚙️ Settings (`tests/settings/workspace-settings.spec.ts`)

| # | Test Name | Tags | Status |
|---|-----------|------|--------|
| 33 | Navigate to account settings page | `@settings @smoke` | ✅ |
| 34 | Navigate to workspace settings page | `@settings` | ✅ |
| 35 | Navigate to members settings page | `@settings` | ✅ |
| 36 | Settings page shows navigation sidebar | `@settings` | ✅ |
| 37 | Admin profile email displayed on account page | `@settings` | ✅ |

---

## Summary

| Area | Total | Smoke | Active |
|------|-------|-------|--------|
| Auth | 5 | 1 | 5 |
| Smoke | 8 | 8 | 8 |
| Apps — Create | 7 | 2 | 7 |
| Apps — Manage | 5 | 0 | 5 |
| Apps — Workflow | 2 | 1 | 2 |
| Datasets — Create | 3 | 2 | 3 |
| Datasets — Upload | 2 | 0 | 2 |
| Settings | 5 | 1 | 5 |
| **Total** | **37** | **15** | **37** |

---

## Tags Reference

| Tag | Meaning |
|-----|---------|
| `@smoke` | Fast sanity check — run first in CI |
| `@auth` | Authentication-related tests |
| `@apps` | App management tests |
| `@datasets` | Knowledge base tests |
| `@settings` | Settings page tests |

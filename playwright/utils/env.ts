/**
 * Typed helpers for reading environment variables used by the test suite.
 * All values fall back to safe localhost defaults so tests run out of the box
 * after copying .env.example → .env.
 */

export const env = {
  baseURL: process.env['PLAYWRIGHT_BASE_URL'] ?? 'http://localhost:3000',
  apiURL: process.env['PLAYWRIGHT_API_URL'] ?? 'http://localhost:5001',
  adminEmail: process.env['PLAYWRIGHT_ADMIN_EMAIL'] ?? 'admin@example.com',
  adminPassword: process.env['PLAYWRIGHT_ADMIN_PASSWORD'] ?? 'your-admin-password',
} as const

export type Env = typeof env

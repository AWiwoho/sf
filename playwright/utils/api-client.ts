/**
 * Thin API client for test data setup and teardown.
 *
 * Uses the Dify REST API directly so tests can create or delete resources
 * without going through the UI — keeping specs fast and focused.
 *
 * Usage:
 *   const client = new ApiClient()
 *   const { id } = await client.createApp({ name: 'Test App', mode: 'chat' })
 *   // ... run test ...
 *   await client.deleteApp(id)
 */
import { env } from './env.js'

interface AppCreatePayload {
  name: string
  mode: 'chat' | 'agent-chat' | 'workflow' | 'completion' | 'advanced-chat'
  description?: string
}

interface AppResponse {
  id: string
  name: string
  mode: string
}

export class ApiClient {
  private readonly baseURL: string
  private token: string | undefined

  constructor(apiURL?: string) {
    this.baseURL = apiURL ?? env.apiURL
  }

  // ─── Auth ──────────────────────────────────────────────────────────────────

  async login(email?: string, password?: string): Promise<string> {
    const res = await fetch(`${this.baseURL}/v1/console/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email ?? env.adminEmail,
        password: password ?? env.adminPassword,
        remember_me: true,
        language: 'en-US',
      }),
    })

    if (!res.ok) {
      throw new Error(`API login failed: ${res.status} ${res.statusText}`)
    }

    const data = (await res.json()) as { data: { access_token: string } }
    this.token = data.data.access_token
    return this.token
  }

  // ─── Apps ──────────────────────────────────────────────────────────────────

  async createApp(payload: AppCreatePayload): Promise<AppResponse> {
    const res = await this.request('POST', '/v1/console/api/apps', payload)
    return res as AppResponse
  }

  async deleteApp(appId: string): Promise<void> {
    await this.request('DELETE', `/v1/console/api/apps/${appId}`)
  }

  // ─── Datasets ──────────────────────────────────────────────────────────────

  async createDataset(name: string): Promise<{ id: string; name: string }> {
    const res = await this.request('POST', '/v1/console/api/datasets', { name })
    return res as { id: string; name: string }
  }

  async deleteDataset(datasetId: string): Promise<void> {
    await this.request('DELETE', `/v1/console/api/datasets/${datasetId}`)
  }

  // ─── Internal ──────────────────────────────────────────────────────────────

  private async request(method: string, path: string, body?: unknown): Promise<unknown> {
    if (!this.token) {
      await this.login()
    }

    const res = await fetch(`${this.baseURL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.token ?? ''}`,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`API ${method} ${path} failed: ${res.status} ${res.statusText}\n${text}`)
    }

    if (res.status === 204) return undefined
    return res.json()
  }
}

# Phase 1 Runbook — Code Review Pilot

End-to-end setup to take this repo (`github.com/AWiwoho/sf`) from "no Dify" to "AI-generated review comments on every PR, with a human-input feedback gate." Includes the minimal Phase 0 prerequisites since they haven't been done yet.

Read [`../ARCHITECTURE.md`](../ARCHITECTURE.md) and [`../ROADMAP.md`](../ROADMAP.md) first if you haven't.

**Pilot scope (per ROADMAP Phase 1):**
- One workflow: Code Review
- One repo: `github.com/AWiwoho/sf`
- One LLM provider: Anthropic (Claude Sonnet 4.6)
- One MCP server: `github-mcp-server`
- Human-input feedback gate after every LLM review (useful / noisy / wrong)

**Estimated wall time to first review:** ~half a day of focused setup, assuming you have docker, a domain you can point at the dev box, and API keys ready.

---

## 0. Prerequisites

- Docker + Docker Compose v2
- ~8 GB RAM available for the Dify stack + sandbox + plugin-daemon + MCP server
- A box that GitHub can reach over HTTPS (a domain on a VPS, or `ngrok`/`cloudflared` for local dev)
- Accounts/keys ready (you'll paste these into `.env` in step 2.2):
  - **Anthropic API key** — for the LLM node
  - **GitHub Personal Access Token (fine-grained)** — scopes: `repo` (Read code, PRs, contents), `pull_requests` (Read + Write to post comments). Limit to `AWiwoho/sf` only.
  - **GitHub webhook secret** — generate a random string (`openssl rand -hex 32`)

---

## 1. Phase 0 — deploy Dify (compressed)

The full Phase 0 in `ROADMAP.md` includes OTel, backups, secrets management. For the pilot we cut to the minimum and add those as Phase 0.5.

### 1.1 Boot the stock stack

```bash
cd docker
cp .env.example .env
# Edit .env: set SECRET_KEY (openssl rand -base64 42), set CONSOLE_API_URL, SERVICE_API_URL, APP_API_URL to your domain
docker compose up -d
```

Wait ~2 minutes. Console comes up at the URL you configured (default `http://localhost`).

### 1.2 Create the admin account + workspace

- Open the console → finish the first-run setup → name the workspace `sf-factory`.
- Settings → Model Provider → install **Anthropic** from the marketplace → paste `ANTHROPIC_API_KEY` → enable `claude-sonnet-4.6` (or the latest Sonnet available in your plugin version).
- Settings → API Keys → create a workspace API key. Save it as `DIFY_API_KEY` in your local notes — you'll need it for the GitHub webhook secret check in step 4.

### 1.3 Seed the knowledge base

- Knowledge → Create knowledge base → name `sf-context`.
- Ingest these documents (Settings: chunk size ~500 tokens, overlap 50, indexing model your Anthropic-compatible embedding or a small OpenAI embedding):
  - `README.md`
  - `CLAUDE.md` (project conventions)
  - `api/AGENTS.md` (backend coding standards)
  - `web/AGENTS.md` (frontend standards) — if reviewing frontend code
  - `factory/ARCHITECTURE.md` — so the reviewer understands the factory boundaries
  - Any ADRs you have (`docs/design/` is a candidate dir to scan)
- After indexing, click "Hit Testing" and try a query like *"What python typing conventions does this repo use?"* — confirm it returns chunks from `api/AGENTS.md`.

---

## 2. Stand up the GitHub MCP server

The github-mcp-server gives the workflow tools like `get_pull_request_diff`, `create_pull_request_review_comment`, etc.

### 2.1 Compose snippet

A ready-to-use compose file is at [`mcp/docker-compose.mcp.yaml`](./mcp/docker-compose.mcp.yaml). Copy `mcp/.env.example` → `mcp/.env`, fill `GITHUB_PERSONAL_ACCESS_TOKEN`, then:

```bash
cd factory/phase1/mcp
docker compose -f docker-compose.mcp.yaml up -d
```

The server now listens on `http://localhost:8765/mcp` (or whatever you configured). For Dify to reach it, **either** put it on the same docker network as Dify **or** expose it on a host the Dify api container can resolve.

### 2.2 Register the MCP server in Dify

- Console → Tools → MCP → Add MCP Server
  - Name: `github`
  - Transport: `streamable_http`
  - URL: the MCP server URL reachable from inside the Dify api container
  - Auth: bearer token if you set one, otherwise none (the server itself authenticates to GitHub via the PAT in its env)
- Click Connect. The tool list should populate (`get_pull_request_files`, `create_pull_request_review`, `list_pull_request_files`, etc.). If you see zero tools, check the api container can reach the URL: `docker exec -it docker-api-1 curl -v <url>`.

---

## 3. Import the workflow

### 3.1 Import the starter DSL

- Console → Studio → Create from DSL → upload [`workflow/code-review.yml`](./workflow/code-review.yml).
- This gives you a **minimal runnable scaffold**: `Start → LLM Reviewer → End`, with the full reviewer prompt pre-loaded as a copy of [`prompts/system.md`](./prompts/system.md) and a user-message template wired to manual input variables (`repo_full_name`, `pr_number`, `pr_title`, `pr_author`, `pr_description`, `pr_diff`).
- The Start node intentionally takes the PR fields as **manual inputs** so you can iterate on the prompt offline — paste a real diff into the form and run it from the Console. The production webhook + tool wiring happens in §3.2.
- After import:
  1. Open the LLM node → swap the model from the placeholder `openai/gpt-4o` to your installed `langgenius/anthropic/anthropic` → `claude-sonnet-4.6` (or the latest Sonnet your plugin exposes).
  2. Click **Debug** → fill in the PR fields with a sample diff → confirm the reviewer produces output in the format specified by the system prompt. **Iterate on prompts here before wiring the webhook.**

### 3.2 Complete the workflow in the UI

The scaffold proves the reviewer logic. Now wire the production I/O — webhook in, GitHub tools, knowledge retrieval, human-input gate, end. The Dify UI is friendlier than hand-editing DSL for these — and the result will be exported back to the repo in step 6.

**A. Replace `Start` with `TriggerWebhook` (inbound edge)**

- Delete the `Start` node.
- Add node: `Triggers → Webhook`
  - Method: `POST`
  - Content type: `application/json`
  - Body parameters (these become `{{#<trigger_id>.body.<name>#}}` in downstream nodes):
    - `action` (string, required) — GitHub sends `opened`, `synchronize`, etc.
    - `pull_request` (object, required)
    - `repository` (object, required)
- Note the generated webhook URL — you'll paste it into GitHub in step 4.

**B. Insert `Tool: github / get_pull_request_files` after the webhook trigger**

- Add node: `Tool → github → get_pull_request_files`
  - `owner`: `{{#<trigger_id>.body.repository.owner.login#}}`
  - `repo`: `{{#<trigger_id>.body.repository.name#}}`
  - `pull_number`: `{{#<trigger_id>.body.pull_request.number#}}`
- Output: the diff JSON (used by the LLM prompt and the post-comment step).

**C. Add `Knowledge Retrieval` pointing at the `sf-context` KB**

- Add node: `Knowledge → Knowledge Retrieval`
  - Knowledge base: `sf-context` (the KB you seeded in §1.3)
  - Query variable: build a short retrieval query from the PR — e.g. point at `{{#<trigger_id>.body.pull_request.title#}}` plus `{{#<trigger_id>.body.pull_request.body#}}`. (You can also use the changed file paths from B's output for tighter retrieval — a small `Code` node that joins filenames is a clean way to do this.)
  - Retrieval mode: `multiple`, top_k: 5, score threshold: 0.5
  - Reranking: enable if you have a reranker installed; safe to skip in v1.
- The output of this node is exposed as `{{#context#}}` to the LLM node — wire it into the LLM's user message in place of the "Knowledge retrieval node is not wired" placeholder.

**D. Rewire the LLM node's user message to use the live PR + diff + context**

- Replace `{{#start_node.repo_full_name#}}` → `{{#<trigger_id>.body.repository.full_name#}}`
- Replace `{{#start_node.pr_number#}}` → `{{#<trigger_id>.body.pull_request.number#}}`
- Replace `{{#start_node.pr_title#}}` → `{{#<trigger_id>.body.pull_request.title#}}`
- Replace `{{#start_node.pr_author#}}` → `{{#<trigger_id>.body.pull_request.user.login#}}`
- Replace `{{#start_node.pr_description#}}` → `{{#<trigger_id>.body.pull_request.body#}}`
- Replace `{{#start_node.pr_diff#}}` → `{{#<files_tool_id>.text#}}`
- Replace the "(Knowledge retrieval node is not wired…)" placeholder with `{{#context#}}`

**E. After the LLM node, add `Tool: github / create_pull_request_review`**

- Add node: `Tool → github → create_pull_request_review`
  - `owner` / `repo` / `pull_number`: same as B
  - `body`: `{{#<llm_node_id>.text#}}`
  - `event`: `COMMENT` (do not use `APPROVE` or `REQUEST_CHANGES` — humans still own the approve/reject decision)

**F. After posting the comment, add `Human Input` for the useful/noisy/wrong signal**

- Add node: `Logic → Human Input`
  - Title: `Was this review useful?`
  - Form fields:
    - `verdict` (radio): `useful` / `partially_useful` / `noisy` / `wrong`
    - `notes` (long text, optional)
  - The form URL is exposed via the public `/v1` API; in Phase 1 you can click through it from the Dify run logs view. In Phase 2 we'll fan this out to Slack.

**G. Update the `End` node**

- Outputs to expose (for logging/Langfuse correlation):
  - `pr_number` ← from trigger
  - `verdict` ← from human input
  - `review_text` ← from LLM
  - `review_url` ← from create-review tool

### 3.3 Publish

Click **Publish** in the top right. The webhook URL is only active for the published version.

---

## 4. Wire GitHub up

On `github.com/AWiwoho/sf` → Settings → Webhooks → Add webhook:

- **Payload URL**: the TriggerWebhook URL from step 3.2.A
- **Content type**: `application/json`
- **Secret**: the webhook secret you generated in §0
- **SSL verification**: enabled
- **Events**: select individual events → check **Pull requests** only
- **Active**: yes

GitHub will send a ping. The webhook delivery page should show a 200. If you get a 4xx, click into the delivery → check "Response" for the Dify error.

> **Note on signature verification:** the current TriggerWebhook node does not verify `X-Hub-Signature-256` natively. For the pilot, restrict the webhook URL with a hard-to-guess path (Dify generates a UUID) and rotate it if leaked. Adding HMAC verification is a Phase 1.5 follow-up — either via a custom-tool node at the top of the workflow that compares signatures, or by fronting the webhook with a tiny verification proxy.

---

## 5. Smoke test

1. Open a draft PR on `AWiwoho/sf` with a trivial change (e.g., edit `factory/phase1/RUNBOOK.md`).
2. In the Dify Console → Studio → your workflow → **Logs**, you should see a run start within seconds.
3. Follow the trace: webhook fired → diff fetched → KB retrieved → LLM produced review → comment posted on the PR → workflow paused at Human Input.
4. Open the PR — verify the comment appears.
5. Open the human-input form, mark `useful` (or whatever fits), submit. Workflow completes.
6. In your trace backend (Langfuse if you wired it, otherwise the Dify Logs view), confirm cost + latency are recorded.

If anything failed, troubleshoot in this order:

| Symptom | Likely cause | Where to look |
|---|---|---|
| Webhook 4xx | Wrong URL or workflow not published | GitHub delivery page → response body |
| Workflow runs but no MCP tools fire | Dify api container can't reach MCP server | `docker exec docker-api-1 curl <mcp-url>` |
| LLM call fails | Model not enabled or out of credits | Settings → Model Provider |
| KB returns nothing | Indexing not finished or query off-topic | Knowledge → Hit Testing |
| Comment doesn't appear on PR | PAT missing `pull_requests:write` | Re-issue the PAT with correct scopes |

---

## 6. Version-control the workflow

Per the ROADMAP, **workflows are reviewed code.**

```bash
# In the Dify console: Studio → your workflow → Export DSL
# Save it as factory/phase1/workflow/code-review.yml
git add factory/phase1/workflow/code-review.yml
git commit -m "feat(phase1): publish initial code-review workflow"
git push
```

Every meaningful change to the workflow goes through a PR (which the workflow itself will review — meta).

---

## 7. Operate the pilot

Per ROADMAP exit criteria, the pilot is "done" when:

- ≥ 50 real PRs have been reviewed over ≥ 2 weeks
- "useful" verdict rate ≥ 50% and trending up
- Cost per PR within budget
- One incident retro completed

**Daily for the first 2 weeks:**
- Skim the human-input verdicts — every `wrong` and `noisy` is a prompt tuning signal.
- Watch the cost dashboard. Set an alert at 2× your expected daily spend.
- Iterate prompts in [`prompts/system.md`](./prompts/system.md) and re-publish. Commit each iteration.

**Weekly:**
- Re-index the knowledge base if you've changed `CLAUDE.md` or `AGENTS.md` files.
- Review which PR types the model handles well vs. poorly. Note patterns for the Phase 2 retro.

---

## 8. What this pilot does NOT do (and shouldn't, yet)

These belong to later phases. Don't add them now or you'll lose the "single thing, one team, prove the model" focus.

- **No auto-approve.** Human gate stays in until ≥ 90% useful rate.
- **No multi-stage chaining.** Code-gen → review chaining is Phase 2.
- **No second team.** Phase 2 onboards team 2.
- **No QA / deploy integration.** Phase 3.
- **No prompt A/B framework.** Iterate single-track; A/B in Phase 4.

---

## Appendix — file map

```
factory/phase1/
├── RUNBOOK.md                       ← this file
├── workflow/
│   └── code-review.yml              ← starter Dify DSL (import → complete in UI → re-export)
├── prompts/
│   ├── system.md                    ← LLM system prompt (canonical, reviewable)
│   └── user.md.tmpl                 ← user prompt template with {{ }} placeholders
└── mcp/
    ├── docker-compose.mcp.yaml      ← GitHub MCP server service
    └── .env.example                 ← env template for the MCP server
```

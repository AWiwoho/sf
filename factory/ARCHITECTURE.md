# SDLC Automation Hub — Architecture

> Goal: turn this Dify instance into an **SDLC automation hub** that takes work from requirement → design → code → review → QA → deploy, with humans in the loop at named gates.
>
> Constraint: **use Dify as-is and extend.** No forks of `api/` or `web/`. Everything we build sits on Dify's extension surface (workflows, plugins, MCP, webhooks, custom tools, public API).

---

## 1. What we get from Dify out of the box

Dify already gives us most of the substrate. We don't have to build any of this.

### 1.1 Backend (`api/`) — Flask + Flask-RESTX + SQLAlchemy + Celery + Postgres + Redis

| Area | Where | What it gives us |
|---|---|---|
| Workflow engine | `api/core/workflow/` | DAG executor with typed variable pool, branching, iteration, loops, sub-workflows |
| Node library | `api/core/workflow/nodes/` | LLM, Agent, Code, HttpRequest, Tool, KnowledgeRetrieval, IfElse, Iteration, Loop, **HumanInput**, ParameterExtractor, QuestionClassifier, VariableAggregator, triggers (webhook/schedule/plugin) |
| Async execution | Celery + Redis (`api/tasks/`, `api/schedule/`) | Long-running workflows, scheduled jobs, retries |
| Code sandbox | `docker/` service `sandbox` | Safe Python/JS execution for Code nodes |
| RAG / knowledge | `api/core/rag/` | Document ingestion, chunking, embeddings, retrieval across 25+ vector DBs |
| Public API | `api/controllers/openapi/` (`/v1`) | Programmatic workflow invocation, file upload, human-input form callbacks |
| Multi-tenancy | Workspace model + `api/core/rbac/` | Tenant isolation, SSO/OAuth, per-workspace API keys |
| Observability | `api/extensions/otel/` | OpenTelemetry; pluggable trace backends (Langfuse, Phoenix, Langsmith) |
| Migrations | `api/migrations/` | Alembic schema versioning |

### 1.2 Frontend (`web/`) — Next.js + TypeScript

- Visual workflow editor (`web/app/components/workflow/`) — drag-and-drop pipeline authoring, the surface our SDLC engineers will live in.
- App/chat/workflow runners, knowledge-base management, logs/traces UI, members/RBAC, API key issuance.
- i18n-ready (`web/i18n/en-US/`) for any user-facing strings we add.

### 1.3 Agent runtime (`dify-agent/`)

Separate FastAPI service that wraps Agenton + PydanticAI. Invoked by the `agent_v2` workflow node. Lets us run autonomous multi-step agents (planner → tool calls → critic loops) without us building agent infra.

### 1.4 Deployment (`docker/`)

`docker-compose.yaml` + `docker-compose.middleware.yaml` spin up: `api`, `worker`, `worker_beat`, `web`, `api_websocket`, `db_postgres`, `redis`, `sandbox`, `plugin_daemon`, `ssrf_proxy`, vector DB (default Weaviate). This is our target topology.

---

## 2. The factory model

SDLC stages map onto Dify primitives cleanly. Each stage is a **workflow**; stages are stitched into **pipelines** (workflow-as-tool composition) and gated by `HumanInput` nodes.

```
                ┌───────────────────────────── Triggers ─────────────────────────────┐
                │  Webhook (Jira/Linear/GitHub)   Schedule (cron)   Plugin event     │
                └────────────────────────────────────┬───────────────────────────────┘
                                                     ▼
   ┌─────────────┐    ┌─────────────┐    ┌──────────────┐    ┌────────────┐    ┌────────────┐    ┌────────────┐
   │ REQUIREMENT │ ─▶ │   DESIGN    │ ─▶ │  CODE GEN    │ ─▶ │   REVIEW   │ ─▶ │     QA     │ ─▶ │   DEPLOY   │
   │   intake    │    │ proposal    │    │   PR draft   │    │  feedback  │    │  test run  │    │ + verify   │
   └──────┬──────┘    └──────┬──────┘    └──────┬───────┘    └─────┬──────┘    └─────┬──────┘    └─────┬──────┘
          │ Human gate       │ Human gate       │                 │ Human gate       │                 │ Human gate
          ▼                  ▼                  ▼                 ▼                  ▼                 ▼
   PM/PO approves     Architect approves    auto/manual      Reviewer approves   CI passes      Release manager
```

### 2.1 Per-stage primitive mapping

| Stage | Dify nodes used | External integration |
|---|---|---|
| **Requirement intake** | `TriggerWebhook` → `KnowledgeRetrieval` (project context) → `LLM` (parse → structured spec) → `ParameterExtractor` → `HumanInput` (PM sign-off) | Jira/Linear MCP server |
| **Design** | `LLM` (system design draft) → `Code` (constraint validation) → `KnowledgeRetrieval` (ADRs, style guides) → `HumanInput` (architect sign-off) | Confluence/Notion MCP |
| **Code generation** | `AgentV2` (planner + tool calls) → `Tool`/`HttpRequest` (file ops, git, gh) → `Code` (lint/format) → push branch + open PR | GitHub MCP server |
| **Code review** | `TriggerWebhook` (PR opened) → `HttpRequest` (fetch diff) → `LLM` (review against ADRs/style) → comment on PR → `HumanInput` (reviewer approval) | GitHub MCP server |
| **QA** | `HttpRequest` (kick CI) → poll/await → `KnowledgeRetrieval` (flake history) → `LLM` (failure triage) → `IfElse` (pass/fail) | CI provider (GitHub Actions, etc.) |
| **Deploy** | `HumanInput` (release approval) → `Tool` (trigger deploy) → `HttpRequest` (health check) → notify | Deploy tool MCP / API |

### 2.2 Where humans live in the loop

`HumanInput` (node `human-input`) pauses a workflow and exposes a form via the public API. We surface those forms in the existing Dify UI or via webhooks to Slack/Teams. **Every stage transition is a `HumanInput` gate by default** until we have confidence to auto-promote.

### 2.3 Composition pattern

Each stage = one Dify workflow, published as a tool via **workflow-as-tool** (`api/core/tools/workflow_as_tool/`). A top-level "Pipeline" workflow chains them. This means:

- Stages are independently versioned and testable.
- We can A/B prompts in one stage without touching others.
- Different teams can own different stages.

---

## 3. Extension surface — where we plug in (no forks)

Everything we add lives in one of these slots. **Nothing requires modifying `api/` or `web/`.**

### 3.1 MCP servers (preferred for external systems)

Dify is an MCP client (`api/core/mcp/`) and MCP tools are first-class workflow tools (`api/core/tools/mcp_tool/`). For each external system in the SDLC, we run an MCP server.

| System | MCP server | Why |
|---|---|---|
| GitHub | `github-mcp-server` (official) or custom | Issues, PRs, diffs, comments, file contents |
| Jira / Linear | community or custom | Requirement intake, status sync |
| CI (GitHub Actions / Buildkite) | custom | Trigger runs, fetch logs, parse results |
| Deploy (ArgoCD / custom) | custom | Promote releases, roll back |
| Slack / Teams | community | Notifications, human-gate fan-out |

MCP servers live **outside this repo** in their own services. They are added per-workspace via the Dify console.

### 3.2 Dify plugins (`api/core/plugin/`, runs in `plugin_daemon`)

Use a plugin when something needs to be packaged, versioned, and reused across workflows — e.g., a "company style guide enforcer" tool, a "Jira ticket → spec" transformer. Plugins are loaded by the `plugin_daemon` Docker service.

### 3.3 Custom tools (`api/core/tools/custom_tool/`)

Short Python/JS snippets that run in the sandbox. Use for one-off transformations that don't deserve a plugin — diff parsing, JSON munging, simple validators.

### 3.4 Webhooks (`api/core/workflow/nodes/trigger_webhook/`)

`TriggerWebhook` nodes give every workflow a public URL. Point GitHub/Jira/CI webhooks at them. This is the inbound edge of the factory.

### 3.5 Knowledge bases (`api/core/rag/`)

Seeded with:
- Codebase docs (READMEs, AGENTS.md, ADRs)
- Style guides, security policies
- Past incident postmortems
- Domain glossary

Retrieved at every LLM step that needs project context.

### 3.6 Public API (`/v1`)

External callers (CLI, bots, internal portals) drive workflows via `POST /v1/workflows/run`. We use this for: human-input form submission, status polling, batch backfills, scheduled triggers from external schedulers.

---

## 4. Deployment topology

Start with the stock `docker/docker-compose.yaml` + `docker-compose.middleware.yaml`. Add:

```
        ┌──────────────────────────────────────────────────────────────┐
        │                   Dify (this repo, unmodified)               │
        │  api · worker · worker_beat · web · sandbox · plugin_daemon  │
        │  postgres · redis · weaviate · ssrf_proxy                    │
        └──────┬─────────────────────────────────────────┬─────────────┘
               │ MCP (HTTP/SSE)                          │ HTTP webhooks
               ▼                                         ▼
        ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
        │ github-mcp   │  │ jira-mcp     │  │ ci-mcp       │  │ deploy-mcp   │
        └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘
               │                 │                │                │
               ▼                 ▼                ▼                ▼
            GitHub            Jira/Linear     GH Actions       ArgoCD/etc.
```

MCP servers run as sibling services (separate compose file or k8s namespace). They scale independently from Dify.

### 4.1 Things we add to the stack day one

- **OTel collector + Langfuse (or Phoenix)** — wired through `api/extensions/otel/`. Required from MVP for prompt/cost/latency visibility.
- **Backups for postgres + the vector DB** — workflows and knowledge bases are the factory's IP.
- **A secrets store** (Vault / Doppler / SOPS) — Dify's `configs/dify_config` reads from env; we pipe secrets in.

---

## 5. Boundaries we will not cross

These are explicit "don'ts" so we keep the as-is promise.

1. **No edits to `api/` or `web/` core code.** If we need behavior Dify doesn't have, we extend via plugin/MCP/custom tool — or contribute upstream.
2. **No schema changes outside Alembic migrations Dify owns.** Our own state (e.g., factory-specific audit logs) lives in adjacent services, not in Dify's Postgres.
3. **No business logic in workflow YAML.** Anything non-trivial goes into a plugin or MCP tool that we can test independently.
4. **Human gates are mandatory until proven safe to remove.** Removing one is a deliberate, audited decision per workflow.

---

## 6. Reference paths (for contributors)

- Workflow engine: `api/core/workflow/`
- Node implementations: `api/core/workflow/nodes/`
- Plugin system: `api/core/plugin/`
- MCP client + server: `api/core/mcp/`
- Tools (builtin / custom / mcp / plugin / workflow-as-tool): `api/core/tools/`
- Public API: `api/controllers/openapi/`
- RAG: `api/core/rag/`
- Agent runtime (separate service): `dify-agent/src/dify_agent/`
- Workflow UI: `web/app/components/workflow/`
- Stock deployment: `docker/docker-compose.yaml`, `docker/docker-compose.middleware.yaml`

See [`ROADMAP.md`](./ROADMAP.md) for the phased delivery plan.

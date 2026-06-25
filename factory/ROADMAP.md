# SDLC Automation Hub — Roadmap

Phased delivery plan for turning this Dify instance into a working SDLC automation hub. Each phase has a **goal**, **scope**, **exit criteria**, and an explicit **out-of-scope** list so we don't drift.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) first.

---

## Operating principles

1. **One pilot team, one pipeline at a time.** No platform-without-a-customer. Every phase ends with a real team using the output.
2. **Humans in the loop by default.** Every stage transition is a `HumanInput` gate until measured data justifies removing it.
3. **Extend, don't fork.** If we feel the urge to edit `api/` or `web/`, stop and reach for a plugin / MCP / custom tool. If that's truly impossible, contribute upstream.
4. **Measure from day one.** OTel + Langfuse (or Phoenix) wired before the first workflow ships. We need cost, latency, and outcome data to argue for promoting gates.
5. **Workflows are reviewed code.** Workflow JSON exports live in a git repo and go through PR review. No "edit in prod console."

---

## Phase 0 — Foundation (≈ 2 weeks)

**Goal:** Dify is running, observable, and one engineer can build a hello-world workflow that calls an external service through MCP.

**Scope**

- Deploy stock Dify via `docker/docker-compose.yaml` + `docker-compose.middleware.yaml` to a shared dev environment.
- Wire OTel → Langfuse (or Phoenix) via `api/extensions/otel/`. Verify traces appear for a sample workflow.
- Set up workspace, SSO, RBAC. Decide tenancy model (single workspace per team vs. shared).
- Stand up secrets management (Vault / Doppler / SOPS) feeding `configs/dify_config`.
- Stand up backups for Postgres and the vector DB.
- Pick and install **one** MCP server end-to-end — recommend `github-mcp-server` since every later phase needs it.
- Seed **one** knowledge base from the target repo's `README.md` + `CLAUDE.md` + ADRs. Confirm retrieval works.
- Create a git repo (separate from this one) for workflow JSON exports + MCP server configs. Document the export/import loop.

**Exit criteria**

- [ ] A trivial workflow (`Webhook → LLM → HumanInput → End`) runs end-to-end in dev.
- [ ] Its trace shows up in Langfuse with cost + latency.
- [ ] GitHub MCP tools are callable from a workflow Tool node.
- [ ] Knowledge retrieval returns relevant chunks from the seeded repo.
- [ ] A workflow export round-trips through the git repo and re-imports cleanly.

**Out of scope**

- Any SDLC stage logic.
- Multiple environments (prod comes in Phase 2).
- Multiple MCP servers.

---

## Phase 1 — MVP: one stage, one team (≈ 4 weeks)

**Goal:** Pick the *single most painful* SDLC stage for one pilot team and automate it end-to-end. Prove the model before going wide.

**Recommended starting stage: Code review.** It has clear inputs (PR diff), clear outputs (review comments), tolerates LLM noise (humans still approve), and produces visible value fast. Requirements/design needs more org buy-in; deploy is too risky for a first build.

**Scope**

- Build one workflow: **`Code Review`**
  - Trigger: `TriggerWebhook` ← GitHub "pull_request opened/synchronize"
  - `HttpRequest` (via GitHub MCP) → fetch diff + changed files
  - `KnowledgeRetrieval` → ADRs, style guide, security checklist
  - `LLM` → produce review comments grounded in retrieved context
  - `Tool` → post comments to the PR
  - `HumanInput` → reviewer marks the LLM review as "useful / noisy / wrong" (we need this signal for tuning)
- Define prompts as versioned assets in the workflow-export repo.
- Add a dashboard (Langfuse or a small custom view) for: review latency, cost/PR, human "useful" rate.
- Pilot with **one** team on **one** repo. Daily check-in for the first two weeks.

**Exit criteria**

- [ ] Pilot team has run the workflow on ≥ 50 real PRs over ≥ 2 weeks.
- [ ] "Useful" rate from the human-input signal is ≥ 50% and trending up.
- [ ] Cost/PR is within budget the team agreed to.
- [ ] One incident retro completed (something *will* go wrong; we document and fix).
- [ ] Workflow JSON, prompts, and MCP config are all in the workflow-export git repo.

**Out of scope**

- Other SDLC stages.
- Other teams.
- Removing the human gate.

---

## Phase 2 — Multi-stage pipeline (≈ 6–8 weeks)

**Goal:** Chain three stages — **Requirement intake → Design → Code generation** — into one composable pipeline, behind explicit human gates. Promote the Phase 1 review workflow to production.

**Scope**

- **Requirement intake workflow**
  - Trigger: Jira/Linear MCP webhook ("ticket moved to Ready").
  - LLM parses freeform description → structured spec (acceptance criteria, scope, non-goals).
  - `HumanInput` → PM signs off on the structured spec.
- **Design workflow**
  - Input: signed-off spec.
  - `KnowledgeRetrieval` over ADRs + existing module docs.
  - LLM proposes design (interfaces, data flow, migration risk).
  - `Code` node runs constraint checks (e.g., "no new top-level deps without sign-off").
  - `HumanInput` → architect signs off.
- **Code generation workflow**
  - Input: signed-off design.
  - `AgentV2` (via `dify-agent`) plans and executes file edits using GitHub MCP tools.
  - `Code` node runs lint/format on diff.
  - Opens a PR, which then flows into the Phase 1 review workflow.
- Stitch the three into one **Pipeline** workflow using **workflow-as-tool** composition (`api/core/tools/workflow_as_tool/`).
- Promote Phase 1 review workflow to a prod environment; pilot team is now a prod customer.
- Spin up a second pilot team on at least the review stage.
- Add a workflow CI: lint workflow JSON, validate node references, smoke-test on a sandbox env on every PR to the workflow-export repo.

**Exit criteria**

- [ ] One ticket has flowed ticket → spec → design → PR → review → merge with humans approving at each gate.
- [ ] Two teams using the review stage in prod.
- [ ] Each gate has measured time-in-stage and approval/rejection rates.
- [ ] Workflow CI blocks broken workflow JSON from merging.
- [ ] Runbook exists for "MCP server is down" and "agent loops forever."

**Out of scope**

- QA and deploy stages.
- Removing any human gates (we collect data but don't act yet).

---

## Phase 3 — Full SDLC: QA + deploy (≈ 6–8 weeks)

**Goal:** Close the loop. Add QA and deploy stages so a ticket can travel all the way to production with humans approving at every gate.

**Scope**

- **QA workflow**
  - Trigger: PR merged (GitHub webhook).
  - `HttpRequest` kicks CI run.
  - Poll / wait for completion (`HumanInput` with a timeout, or a scheduled re-entry).
  - On failure: `KnowledgeRetrieval` over flake history → LLM triage → comment on PR.
  - On success: emit "ready to deploy" event.
- **Deploy workflow**
  - Input: "ready to deploy" event.
  - `HumanInput` → release manager approves.
  - Deploy MCP / API call.
  - `HttpRequest` → post-deploy health check.
  - On failure: notify + auto-revert workflow.
- Add cross-cutting **Audit log** — a sibling service consuming Dify webhooks for every gate decision. Stored outside Dify Postgres so it survives upgrades.
- Roll out to a third team. At least one team is using the **full** pipeline.

**Exit criteria**

- [ ] One ticket has flowed all the way from "ticket moved to Ready" to "deployed and healthy" with the factory.
- [ ] Audit log captures every gate decision (who, when, why).
- [ ] Mean time from "Ready" to "Deployed" measured and reported.
- [ ] Runbooks exist for failed deploys and CI flake storms.

**Out of scope**

- Auto-approval at any gate (still humans-only).
- Multi-cloud / multi-region deploy (one target environment is enough).

---

## Phase 4 — Productize the factory (≈ ongoing)

**Goal:** Make the factory a first-class internal product. Reduce per-team onboarding cost. Begin justifying gate removal with data.

**Scope**

- **Templates.** Publish reusable workflow templates per stage (e.g., "JS repo review", "Python service code-gen"). New teams clone, configure, ship.
- **Self-service onboarding.** A doc + CLI script that takes a repo URL and produces a configured workspace.
- **Gate promotion.** For each gate, look at approval rates and human-rejection reasons. Where rejection is rare and reasons are mechanical, replace human gate with an automated validator + escalation.
- **RAG quality program.** Periodic re-indexing, eval set per knowledge base, retrieval quality dashboard.
- **Cost controls.** Per-workspace budgets via Dify's existing limits + alerts from Langfuse.
- **Agent strategy library.** Curate which `AgentV2` strategies work best for which stages; codify in templates.

**Exit criteria** — none; this is steady-state.

---

## Decisions deferred until we have data

- Whether to fork Dify. **Default: no.** Revisit only if a specific capability is genuinely impossible to add via plugin/MCP and the upstream path is blocked.
- Whether to ship a custom UI. **Default: no, use the Dify console.** Revisit when non-engineer personas (PMs, release managers) struggle with it.
- Multi-tenant vs. multi-workspace. **Default: one workspace per team.** Revisit when we have > 10 teams.
- Whether to expose the factory externally. **Out of scope for this roadmap.**

---

## Risks to watch

| Risk | Phase it bites | Mitigation |
|---|---|---|
| LLM cost runs away | 1 onward | Langfuse budgets + per-workflow limits; cache via Dify's caching where possible |
| MCP server unreliability | 1 onward | Timeouts on every Tool node; circuit-breaker pattern in custom tools; runbook for each MCP |
| Agent loops / hangs | 2 onward | Hard step-count and wall-clock limits on `AgentV2`; alerting on long-running workflows |
| Knowledge base drift | 1 onward | Scheduled re-index; eval set per KB; flag low-confidence retrievals |
| Workflow sprawl | 3 onward | Workflow CI; ownership labels; quarterly pruning review |
| Dify upstream breaking change | always | Pin Dify version; test upgrades in dev first; "extend, don't fork" keeps us upgradeable |
| Humans rubber-stamp gates | 3 onward | Track approval *time* — sub-5-second approvals are a red flag; sample audits |

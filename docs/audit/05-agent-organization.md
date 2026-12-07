# 5. Multi-Agent Organisation

## 5.1 Right-sizing

The brief proposes more than 40 agents. For a static, one-person educational site, **[Opinion]** most of those roles would produce reports that nobody acts on, cost tokens, and add review burden for one maintainer. The brief itself warns against "uncontrolled agent proliferation" and against "confusing complexity with innovation".

This audit was produced by one agent (Claude Code) working through those roles in turn. **No sub-agents were spawned**: no claim is made of parallel independent agents that did not exist.

The design below keeps **7 standing agents**. Each maps to a recurring, checkable piece of work. The other roles in the brief are *review checklists* that an agent applies, not separate agents.

| # | Agent | Responsibility | Inputs | Outputs | Permissions | Measured by | Absorbs these roles from the brief |
|---|---|---|---|---|---|---|---|
| 1 | **Orchestrator (CTO/CPO)** | Splits issues into tasks, assigns them, tracks dependencies, keeps `docs/` current | Issues, backlog, ADRs | Task plan, execution log | Read repo; open issues and PRs | Cycle time; % of tasks with evidence | CTO, CPO, Strategy, Product Manager |
| 2 | **Data Steward** | Fetches sources, builds, validates, checks licences | `tools/`, source URLs, `DATA_LICENSES.md` | Data PR plus validation report | Read and write `data/` on a branch; network access to source hosts only | Data age; validation pass rate | Database Engineer, Data Quality, Knowledge Mgmt, Legal research (licences) |
| 3 | **Builder** | Writes code and tests for one task | Task, acceptance criteria | PR with tests | Write on a feature branch only | Tests passing; reverted PRs | Frontend, Backend, API, Performance, Automation, DevOps engineers |
| 4 | **Independent Reviewer** | Challenges every PR: correctness, security, accessibility, scientific accuracy | PR diff, checklists | Review with findings | Read only; comment | Escaped defects | CQO, CISO, AppSec, Privacy, Accessibility, Code Quality, Research Verification |
| 5 | **Science Verifier** | Checks claims, numbers and text against the primary sources | UI text, methodology, data | Claim table: verified, uncertain, wrong | Read only; web access to the literature | Uncorrected errors reported by users | Academic Researcher, Statistician, Data Scientist |
| 6 | **Cost and Risk Controller (CFO)** | Blocks PRs that add paid services or metered APIs without an ADR and a cap | PR diff, `package.json`, workflows | Approve or block with a reason | Read only; required status check | $ spent vs. budget; caps in place | CFO, Financial Modelling |
| 7 | **Research and Growth Analyst** | Market, partner and grant research on request | Questions from the owner | Cited briefs (facts separate from opinion) | Web read only; **never contacts anyone** | Briefs used in decisions | Market, Competitive, BD, Partnerships, Growth, Monetisation, Customer research |

## 5.2 Governance

- **Human approval gates (never automated):** merging to `main`; any spend; any outreach to people or organisations; changes to licences, privacy text or the hosting provider; deleting data; publishing releases or DOIs.
- **Verification:** Builder ≠ Reviewer, so no agent approves its own work. Any change to scientific content needs the Science Verifier.
- **Conflict resolution:** Reviewer and Builder disagree → Orchestrator writes out both positions → the owner decides → the decision is recorded as an ADR.
- **Shared knowledge:** `docs/` (architecture, ADRs, audit) is the only shared memory, so agents read it and don't rely on chat history.
- **Logs:** every agent run is a CI job or PR with its full output kept. Token and cost use is recorded in the PR description.
- **Cost control:** a monthly agent budget set by the owner. The Orchestrator stops scheduling when 80% is used.
- **Failure recovery:** agents work only on branches; a failure means closing the PR. Scheduled jobs are idempotent.
- **Escalation:** at any point of uncertainty about licences, safety or money, stop and open an issue labelled `needs-owner`.

## 5.3 Implementation order
1. Data Steward as a scheduled GitHub Action (deterministic scripts, **no LLM needed**) — Phase 1.
2. Independent Reviewer on PRs (an LLM review run only when the owner asks, to keep cost bounded) — Phase 2.
3. Cost Controller as a deterministic CI check (grep for new domains, SDKs or secrets) — Phase 2.
4. The rest on demand, at the owner's request only.

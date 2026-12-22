# Handshake: Plan.md

This file is the persistent memory of the project. Every session and every handover starts by reading it and ends by updating the checkboxes and the progress log.

---

## 0. Rules (read first)

1. **No emojis and no long em dashes** anywhere: docs, code, UI text, commit messages. Use icons (Atlaskit icons or our own SVGs) where visuals are needed.
2. **No AI-sloppy UI/UX.** Every screen must look deliberate and premium. Follow the design direction in section 8, not a generic template.
3. **Git.** Commit and push at meaningful points.
   - Never commit or push as Claude, Kiro or any other AI agent.
   - Never add an AI as co-author, contributor or collaborator: no `Co-Authored-By` lines for AI tools.
   - Commits go only through the team members' own GitHub accounts: `ahammadshawki8` (Shawki) and `ashfaqstu` (Ashfaq).
4. **Plan.md is the only planning and status doc.** No summary files after tasks. Two other docs are allowed:
   - `README.md` (public facing)
   - `JUDGES.md` (install and test guide for judges)
5. **Update the progress log and checkboxes** in this file after every meaningful piece of work.
6. **Work is serial, never parallel.** Only the person holding the baton edits the repo. Hand over using the protocol in section 12.
7. **AI never decides money or scope.**
   - Every number shown to a client comes from Jira estimates and the deterministic solver.
   - AI (Rovo) only interprets text and explains.
8. **The client never sees internal data.** Hourly cost, margin and internal comments never reach the customer portal.
9. **Demo data is clearly labelled `[Sample]`** and can be removed in one click.
10. **Never fake a working feature in the video.** If something only works with seeded data, say so in JUDGES.md.
11. **The judge path must work on a fresh site** using only the install link and JUDGES.md.

---

## 1. Project inputs (locked)

- **Name:** Handshake
- **Tagline:** Turn every scope change into a handshake
- **Elevator pitch (176 characters):** Agencies lose money doing unpaid extra work for clients. Handshake helps both sides agree on a fair trade in minutes, then updates the Jira plan and the contract automatically.
- **Competition:** Codegeist 2026, https://codegeist2026.devpost.com/
- **Deadline:** Tue 22 Dec 2026, 12:00 PT, which is **Wed 23 Dec 02:00 Bangladesh time (BST, UTC+6)**.
  - Internal target: submitted by **22 Dec 22:00 BST**.
- **Category:** Apps for Business Teams. Fallback: Specialized Industries (agencies).
- **Bonus prizes to tick:**
  - Best Agents (rovo:agent + reusable actions), the primary target
  - Teamwork Graph
  - Atlassian MCP
- **Repo:** https://github.com/ahammadshawki8/handshake (private for now; make it public before submission)
- **Platform:** Atlassian Forge (required). Products:
  - Jira (required)
  - Jira Service Management (customer portal + approvals)
  - Confluence
  - Rovo, Teamwork Graph
- **Background research:** `../Codegeist_2026_Idea_Report.md`, `../research_notes_2026-12-18.md`, `../Codegeist_2026_Four_Shortlisted_Ideas.md`

---

## 2. Team and split (50/50, serial)

- **Shawki (`ahammadshawki8`)**
  - Phase 1: planning and scaffold.
  - Phase 3: finalizes the product end to end, then video editing (16 to 24 h), the Devpost story and the submission.
- **Ashfaq (`ashfaqstu`)**
  - Phase 2: builds the product end to end, tests the install link, writes JUDGES.md, records a raw walkthrough for Shawki.

| Phase | Owner | Window (BST) | Ends with |
|---|---|---|---|
| 1. Plan + scaffold | Shawki | 18 Dec to 19 Dec morning | Handover 1 to Ashfaq |
| 2. Build | Ashfaq | 19 Dec to **21 Dec 18:00** | Handover 2 to Shawki |
| 3. Finalize + video + submit | Shawki | 21 Dec 18:00 to 22 Dec 22:00 | Submitted |

Only two handovers are planned. If Ashfaq is blocked, a short mid-build handover is allowed, but avoid it.

---

## 3. Description

Handshake is a Forge app for agencies that deliver fixed-price client projects in Jira. When a client asks for "one more thing", Handshake reads the agreed scope and finds fair ways to fit the request:
- **pay** for it;
- **swap** it for optional work that has not started;
- **defer** it to a later phase;
- **mix**: swap part and pay the rest.

It shows only valid trades: it never removes something another feature depends on. The client sees client-safe options in the Jira Service Management portal and approves one on their own phone. Once approved, Handshake updates:
- the Jira plan;
- the contract annex in Confluence;
- the budget ledger.

If anything changed while the client was deciding, the approval is refused and a fresh proposal is made.

---

## 4. Problem statement

**Who.** Software and digital agencies that sell fixed-price projects and run delivery in Jira:
- the agency project manager or account lead;
- the agency owner, who carries the margin;
- the client, who does not use Jira.

**Pain.** A client asks for more mid-project without more budget. The agency says yes to keep them happy, developers work unpaid hours and the project slips. Approvals happen by email and the decision never reaches the Jira plan.

**Why existing tools fail.**
- Scope apps detect and record change, but do not help both sides reach an agreement and apply it:
  - Marketplace: ScopeDebt, ScopeProfit, Scope Guard, ScopePulse
  - 2026 entries: MarginGuard, ChangeGuard, Notchcard
- JSM approvals can capture a yes or no, but they do not know which trades are valid.

---

## 5. Research and key numbers (cite in Devpost; verify the starred ones before submission)

| Fact | Source |
|---|---|
| *57% of surveyed agencies lose USD 1,000 to 5,000 per month on unbilled work (Ignition 2025; covers unbilled work generally, not only scope creep) | https://www.ignitionapp.com/news/2025-agency-pricing-cashflow-report |
| An agency with about 800 clients and 150 staff asked the Atlassian Community how to manage client change requests in Jira Cloud | https://community.atlassian.com/forums/discussion/3174281/change-request-management |
| Teams export budgets to spreadsheets and approve changes by email because clients do not use Jira | https://community.atlassian.com/forums/discussion/3321180/how-do-you-show-budget-and-get-change-approvals-from-a-client-who-doesnt-use-jira |
| JSM portal customers can approve without an agent licence | https://support.atlassian.com/jira-service-management-cloud/docs/what-are-approvals/ |
| *Find one more independent statistic on scope creep or fixed-price overruns (for example PMI Pulse of the Profession) | to research in Phase 3 |

What the judges told us (Adam Moore, Forge Group PM, build session at 27:30):
- Solve a real customer problem on the platform.
- Fit seamlessly into existing workflows.
- Make it Marketplace-worthy.
- Show one golden journey in the video.

---

## 6. Features (each lists what it depends on)

| ID | Feature | Depends on | Priority |
|---|---|---|---|
| F1 | **Setup: use with my project + sample data**. *Use with my project* (the real product): pick an existing Jira project, enter fixed price and hourly rate, mark optional tasks (label `scope-optional`; bulk by Low priority), dependencies from existing "blocks" links, tasks without estimates flagged, create or pick the client requests desk, add the client requester(s) and approver by email (or the admin themselves), optionally link the Confluence contract page, then *Lock approved scope* (F2). *Try with sample data* creates the `[Sample]` inputs (software project with 10 to 12 tasks, estimates, one hard dependency chain, optional flags; Confluence contract space) and then runs the same onboarding steps. One click removes the sample. Every step is idempotent and shown as a progress checklist. | none | P0 |
| F2 | **Scope baseline**: snapshot of the approved scope (task keys, estimates, status, optional/required, dependencies, rate, budget); versioned, with a plan hash | F1 | P0 |
| F3 | **Trade solver** (deterministic, section 9) returning pay / swap / defer / mix options, with reasons for blocked swaps | F2 | P0 |
| F4 | **Trade Board** (Jira project page): the request, a budget meter, option cards, an explanation when a swap is invalid, a "Send to client" button | F3 | P0 |
| F5 | **Client view in the portal**: a request-detail panel showing client-safe options and the price difference; the client approver picks one and approves with one tap, recorded as a native JSM approval; the requester and the approver are different client people (JSM never lets a reporter approve their own request); QR code on the Trade Board for the phone | F4 | P0 |
| F6 | **Stale-proof approval**: the proposal stores the plan hash; on approval the hash is recomputed; on mismatch the proposal is voided, the client is told, and a new proposal is offered | F2, F5 | P0 |
| F7 | **Apply the deal**: new task created and estimated; swapped tasks moved to a `Phase 2` version with a comment; links updated; Confluence annex page "Change Agreement CR-n" written; ledger updated; idempotent by approval key | F5, F6 | P0 |
| F8 | **Scope Broker Rovo agent**: interprets the free-text request, quotes the matching contract clause, explains options. Actions: `get_scope_baseline`, `find_trades`, `explain_trade`, `create_change_request` | F3 | P1 |
| F9 | **Teamwork Graph context**: curated query for work item dependencies (blocks/links) and owners; shown as "Who is affected" on option cards; feeds the solver's dependency set when available | F2 | P1 |
| F10 | **rovo:mcp**: exposes the F8 actions to Claude Code, Cursor and others | F8 | P2 |
| F11 | **Deal ledger**: every trade per client, hours swapped, money recovered, goodwill exceptions with reason | F7 | P2 |
| F12 | **Workflow validator** (optional): blocks moving an unapproved, out-of-scope task to In Progress | F2 | P3 |
| F13 | **Issue panel**: on any task, shows whether it is in the baseline, swapped or deferred, and its deal history | F7 | P2 |

---

## 7. Core user journey (the golden journey; the video follows this)

1. **Mira** (agency PM) runs a fixed-price USD 3,000 website for client **Northwind Bakery**.
2. **Sam**, Northwind's marketing lead, raises a portal request: "Can we add multilingual support?" **Olivia**, the Northwind owner who holds the budget, is the client approver.
3. In Jira, Mira opens the **Trade Board**:
   - The Scope Broker agent turns the request into a scope item and quotes contract clause 4.2.
   - Mira confirms an estimate of 12 h.
4. The solver shows four options:
   - Pay USD 360.
   - Swap the blog (8 h) and the newsletter signup (4 h).
   - Defer to Phase 2.
   - Swap the blog and pay USD 120.
5. Mira tries to swap the payment form. Handshake blocks it and explains that checkout depends on it.
6. Mira sends the options to the client. A QR code appears.
7. Olivia scans it on her phone, sees the options in plain words, and approves "Swap blog + newsletter".
8. On Mira's laptop, the Jira plan updates live:
   - the multilingual task is added;
   - the blog and the newsletter move to Phase 2;
   - the Confluence annex is written;
   - the budget meter still reads USD 3,000.
9. **Stale-approval check:** with a proposal pending, a dev logs that the blog has started. The client approves, and Handshake refuses and re-proposes.

---

## 8. Design direction (locked in Phase 1; refine in Phase 3)

- **Feel:** a calm deal room rather than a dashboard.
  - Native to Atlassian: Atlaskit tokens, typography and spacing, so it feels first-party in Jira and the portal.
  - One signature element: the **balance bar**, a horizontal scale that shows scope added against scope released and tips visibly as options are chosen.
- **Colour:** Atlaskit neutrals plus one accent for "agreed" (deep teal) and one for "costs money" (amber). Red only for blocked swaps.
- **Option cards:**
  - Show the title, a one-line consequence ("Blog moves to Phase 2"), the price difference, and the "affected" people (avatars from the Teamwork Graph).
  - No walls of text.
- **Portal view (phone first):**
  - Large tap targets and plain language, with no internal terms (no "story points", no "estimate").
  - A confirmation screen with a handshake icon (our own SVG).
- **Motion:** subtle. The balance bar animates between options, and a completed deal briefly highlights the changed tasks.
- **Copy rules:** short sentences, no jargon, no emojis, no long dashes.
- **Avoid:** generic AI gradients, glassmorphism and emoji badges.

---

## 9. Architecture

```
            Client (phone)                            Agency PM (laptop)
                 |                                            |
   JSM customer portal                            Jira project page: Trade Board
   portal request-detail panel (Custom UI)        issue panel, admin/setup page (Custom UI)
                 |                                            |
                 +------------------- Forge bridge -----------+
                                       |
                              Forge resolvers (Node)
          +-----------------+----------+-----------+--------------------+
          |                 |                      |                    |
   Baseline service   Trade solver         Proposal service      Deal executor
   (snapshot, hash)   (deterministic)      (send, version,       (idempotent writes:
          |                 |               stale check)          Jira, Confluence,
          |                 |                      |              ledger)
          +--------+--------+----------+-----------+--------------------+
                   |                   |
           Forge storage         Atlassian APIs
           (KVS entities:        Jira REST (asApp), JSM REST (approvals, portal),
           baselines,            Confluence REST (annex page),
           proposals, deals,     Teamwork Graph (requestTeamworkGraph, curated query)
           ledger, settings)
                   |
   Rovo agent "Scope Broker" + actions ---- rovo:mcp (same actions for external agents)
   Events: avi:jira:updated:issue (approval/status change) -> async queue -> Deal executor
```

### Modules (manifest; verify names against current Forge docs)

- `jira:projectPage`: Trade Board
- `jira:issuePanel`: scope status per task
- `jira:adminPage`: setup, sample data, rate and settings
- `jiraServiceManagement:portalRequestDetail` (or the current portal panel module): client view
- `trigger` on Jira issue events
- `consumer` + `queue` for async execution
- `rovo:agent`, `action` (x4), `rovo:mcp`
- `function`, `resource` entries

### Scopes (keep minimal)

- `read:jira-work`, `write:jira-work`, `manage:jira-project` (versions)
- JSM read/write as needed
- Confluence read/write page
- `storage:app`
- `read:graph:issue:jira` and the related graph scopes
- `read:app-system-token` only if needed

### Data model (KVS entities)

- **Baseline:** `{ projectKey, version, items[{key, summary, estimateH, status, optional, dependsOn[]}], rate, budget, hash, createdAt }`
- **Proposal:** `{ id, requestKey, baselineHash, options[], clientSafeOptions[], status: draft|sent|approved|void, chosenOptionId }`
- **Deal:** `{ id, approvalKey (unique), proposalId, applied: bool, changes[], annexPageId, createdAt }`
- **Ledger:** append-only entries per project/client

### Known platform notes (from research)

- Teamwork Graph needs an org-admin install, and missing scopes fail silently. Use curated queries; persisted queries had a 502 bug in Nov.
- Workaround for rovo:mcp with Jira + Confluence installs: community thread 103670.
- From 5 Jan 2027, `app.rovo` metadata is required for mcp and skill. Add it now.
- JSM approvals (spiked on 18 Dec on one-atlas-z4z7v):
  - Approval settings on workflow statuses are hidden from the REST API, so code cannot build an approval step. Use the stock "Service Request Fulfilment with Approvals" workflow that the IT service management template (`com.atlassian.servicedesk:itil-v2-service-desk-project`) creates; it is mapped to the "Service request with approvals" issue type.
  - That workflow starts in "Waiting for approval". The approver list comes live from the Approvers field (`customfield_10003` on our site; look it up by name, the id differs per site). Setting the field later updates the open approval, so Send to client = set Approvers to the client approver.
  - JSM excludes the reporter from approvers, even when the field names them. Hence two client roles: requester and approver.
- Forge LLMs are not needed. Use Rovo for language and keep the app "Runs on Atlassian" (no egress) if possible.

---

## 10. Trade solver spec (deterministic)

**Inputs**
- Baseline items.
- The new request R with a confirmed estimate `eR`.
- `rate`.
- Optional `maxPay`.

**Candidate items** must satisfy all of:
- `optional == true`
- status is not In Progress or Done
- the item is not depended on by any required item that stays in scope (follow the dependency closure)

**Algorithm**
- Enumerate subsets of candidates (n up to about 15, brute force is fine; use DP if larger) where the swapped hours lie between `eR - tolerance` and `eR + tolerance`.
- Score each subset by:
  - client value lost: `sum(priorityWeight)`
  - schedule impact
  - leftover money

**Options returned**
- **Pay:** `eR * rate`.
- **Swap:** the best 1 or 2 exact-or-close subsets.
- **Mix:** the best partial swap plus pay for the remaining hours.
- **Defer:** R goes to Phase 2 at USD 0 now.
- Keep only Pareto-optimal options, at most 4.

**Blocked explanation.** For any item the PM tries to remove manually, return the dependency chain: "Checkout depends on Payment form".

**As built (F3, 19 Dec)**
- Value lost = priority weight (Highest 8, High 5, Medium 3, Low 1, Lowest 0.5, none 3). One hour of gap weighs 1. Score = value lost + gap.
- Tolerance = 10% of the request, at least 1 h.
- A candidate takes its whole dependent closure with it; the closure must be all optional and unstarted. Items in the `Phase 2` version are out of scope.
- Mix = the best swap minus its least valued item, paying that item's hours ("Swap Blog and pay USD 120"). With no multi-item swap: the partial swap that releases the most hours, rest paid.
- Options: Pay, best swap, mix, a second swap if there is room, Defer. Pareto filter on (price, value lost); Defer always kept; at most 4; `maxPay` hides what the client cannot afford.
- The PM's hand-picked swap (`evaluateSwap`) returns a priced swap or mix, the dependents it pulls in, or every reason it is blocked.
- The plan hash now also covers each item's versions (moving a task to Phase 2 changes it).

**Unit tests (Jest)**
- dependency closure
- no In Progress or Done items
- exact swap
- mix
- empty candidate set
- stale hash detection
- idempotent execution

---

## 11. Implementation checklist (ordered; demo-critical first)

### Phase 1: Shawki (plan + scaffold)

- [x] Lock idea, name, tagline, pitch
- [x] Create private repo, invite ashfaqstu
- [x] Write Plan.md
- [x] Ashfaq accepts the repo invite
- [x] Ashfaq (Mohammad Ashfaqul Hasan) added as Admin contributor on the Forge app (18 Dec)
- [x] `forge create` the app scaffold (Custom UI + React), manifest with stubbed modules, first deploy
- [x] Dev site ready: https://one-atlas-l9q7i.atlassian.net (Codegeist demo site, expires 2027-03-18)
- [x] README stub, MIT licence, .gitignore
- [x] Handover 1 note in the progress log

### Phase 2: Ashfaq (build), in this order

**P0: must work for the video**
- [x] F1 setup: use with my project + sample data + remove sample (admin page), idempotent re-run (Ashfaq confirmed the screens in the browser on 19 Dec)
- [x] F2 baseline snapshot + plan hash (Jest: 11 unit tests)
- [x] F3 solver + Jest tests (section 10): `src/lib/solver.js`, 20 solver tests; verified live on NWB
- [x] F4 Trade Board UI with the balance bar, option cards, blocked-swap explanation, Send to client, QR code (Ashfaq confirmed in the browser, 19 Dec)
- [x] F5 portal client view (phone first) + native JSM approval wiring (Ashfaq confirmed, 19 Dec)
- [x] F6 stale-approval check + re-propose flow: on panel load, on tap, and again in the executor (holds the deal)
- [x] F7 deal executor: Jira changes, Phase 2 version, Confluence annex, ledger, idempotency (verified live on NWBCR-5, then reset)

**P1: bonus prizes**
- [x] F8 Scope Broker Rovo agent + 4 actions (prompt in a resource file). Verified in Rovo chat on 19 Dec: clause 4.2 quoted, estimate asked for, options sent for NWBCR-7.
- [x] F9 Teamwork Graph curated query (dependencies + owners) shown on option cards (Ashfaq confirmed, 19 Dec)
- [x] F13 issue panel: state, trade check, change agreement history; flags unplanned work (verified live, 19 Dec)

**P2: nice to have**
- [x] F10 rovo:mcp exposing the same actions (+ `app.rovo` metadata). Verified from Claude Code on 19 Dec.
- [x] F11 deal ledger page, with goodwill exceptions (verified live on 19 Dec through the self-test; the screen itself has not been checked in a browser)

**Ship readiness**
- [x] Remove the developer self-test web trigger (`handshake-selftest`, `src/selftest.js`) and the `HS_SELFTEST_TOKEN` variable (19 Dec)
- [x] Deploy the finished app to `production` (19 Dec, production version 2.0.0, eligible for Runs on Atlassian)
- [ ] Distribution: share the install link; install on a second clean site and run the golden journey from JUDGES.md
- [x] JUDGES.md: requirements, steps, expected numbers, stale demo, MCP, own project, cleanup, known limits (install link placeholder to fill)
- [ ] One install swap in community thread 103885
- [ ] Record a raw screen walkthrough of the golden journey for Shawki (unedited is fine)
- [x] Handover 2 note: what works, known issues, App ID (install link pending distribution); HANDOVER.md rewritten for Phase 3

### Phase 3: Shawki (finalize + video + submit)

- [ ] Fresh-site run of JUDGES.md; fix rough edges and polish the UI copy
- [x] Verify starred research numbers; add one more source (PMI 2018, Ignition 2025)
- [x] Video (under 5 minutes, section 13) recorded, edited and uploaded publicly to YouTube: https://youtu.be/6m9M_PR7PsM (4:32)
- [x] Devpost story (template `devpostStoryRule.md`), images, architecture poster: `submission/story.md`
- [x] Submission form (section 14), make the repo public, submit by 22 Dec 22:00 BST (hard deadline 22 Dec 12:00 PT = 23 Dec 02:00 BST)

### Cut list (cut from the top of this list first if behind)

1. F12 workflow validator
2. F11 ledger page
3. F10 MCP
4. F13 issue panel
5. F9 avatars (keep the query in a minimal form for the bonus)

**Never cut:** F1 to F7 and F8.

---

## 12. Handover protocol

The person handing over:
1. Commits and pushes everything.
2. Updates the checkboxes.
3. Writes a progress log entry with:
   - what was done;
   - what is next (exact checkbox);
   - known bugs;
   - deploy state (`forge deploy` env, installed sites);
   - the App ID and install link.

The person receiving starts by reading Plan.md top to bottom and running the golden journey once before changing anything.

---

## 13. Testing and demo plan

**Tests**
- Jest unit tests for the solver, the hash and idempotency.
- A manual golden-journey checklist on a clean site before each handover.

**Edge cases**
- an empty candidate set (only Pay and Defer are offered)
- the client rejects every option
- a double approval event
- the client opens the portal link as a different customer (for example the requester, who can see but not choose)
- the app is uninstalled and reinstalled

**Video outline (under 4:45)**

| Time | Content |
|---|---|
| 0:00 to 0:15 | Wow: split screen, the phone tap "Approve swap", Jira replans live |
| 0:15 to 0:45 | Problem: agency story, numbers, the email-approval workaround |
| 0:45 to 2:45 | Golden journey (section 7) |
| 2:45 to 3:30 | Stale approval refused; idempotency; the ledger |
| 3:30 to 4:15 | Under the hood: architecture, manifest modules, Rovo agent, Teamwork Graph query, MCP call from Claude Code |
| 4:15 to 4:40 | Impact and close with the tagline |

---

## 14. Submission checklist

- [ ] App built on Forge, integrating Jira, JSM, Confluence, Rovo and Teamwork Graph
- [ ] Install link (distribution "sharing" enabled) + App ID from the developer console
- [ ] JUDGES.md / testing instructions covering every configuration step (MCP: remind judges to enable tools in app settings)
- [ ] Public YouTube video under 5 minutes, no copyrighted music
- [ ] Category: Business Teams, with a short explanation
- [ ] Bonus prizes ticked, with a write-up for each (Agents, Teamwork Graph, MCP)
- [ ] Description, plus how it meets the technology requirement
- [ ] Form fields:
  - project start date
  - the "Which AI tools" answer: Claude Code
  - Forge feedback
  - survey
  - eligibility checkboxes
- [ ] Teammate ashfaqstu added on Devpost and invitation accepted
- [ ] Repo public, MIT licence, README

---

## 15. Risks and fallbacks

| Risk | Fallback |
|---|---|
| Portal custom panel module limits (customer context, actions) | Client picks the option with a portal form field (select list) plus native approval; the panel only displays options |
| Approval event not delivered as expected | Trigger on status transition of the change request to Approved; idempotent executor |
| Teamwork Graph returns empty data on judges' sites | Solver uses Jira issue links directly; option cards fall back to Jira assignees and say "via Jira"; still show the graph query in the video from our site |
| rovo:mcp bug with Jira + Confluence install | Apply the workaround from thread 103670; otherwise demo MCP on the dev site and document it |
| Confluence write fails on the judges' site (Jira-only install) | Make Confluence optional; write the annex as a Jira comment + attachment instead |
| Time overrun in Phase 2 | Follow the cut list; Shawki's 30-hour window is protected |
| Name clash ("Handshake") on Marketplace/Devpost | Check in Phase 1; fallback names: Swapline, Barter |

---

## 16. Current status

Build finished and verified on 20 Dec (dev 3.7.0; sample reset, fresh request NWBCR-11). Phase 3 (Shawki): production deploy, install link, video, Devpost submission. HANDOVER.md was retired on 20 Dec; its still-useful parts are below.

### Before the submission (open)

- [x] Deploy to `production` (20 Dec, 2.1.0) (`forge deploy -e production`; no new scopes since 2.0.0, so no re-approval) and redeploy after any later change.
- [x] Copy the install link (developer console > Handshake > Distribution; sharing is already on) into JUDGES.md, section 2.
- [x] Clean-site run of JUDGES.md from the install link on a site with no Handshake (20 Dec, handshake-judge-test, production 2.2.0).
- [x] Make the repo public (also fixes the gadget thumbnail, which loads from GitHub).
- [ ] Optional: one install swap in community thread 103885.
- [x] Video under 5 minutes, public on YouTube, no third-party music or trademarks without permission (https://youtu.be/6m9M_PR7PsM).
- [ ] Devpost: text description, "how it meets the technology requirement", category (Apps for Business Teams), one bonus prize write-up. A Submission can win one Grand Prize and one Bonus Prize.

### Demo and video tips

- Before every take: **Handshake setup > Reset the sample** (plan back, ledger and annex pages cleared, fresh request from Sam).
- The admin plays Olivia, the client approver; Sam is a portal-only customer and never needs to act.
- Negotiation take: send the pay option at 400 with a terms line, offer 250 as the client, counter 330 on the board, accept as the client. Keep both tabs side by side to show the live updates.
- Stale demo: send, move **Blog** to In Progress, tap Approve in the client view; move Blog back afterwards.
- Scope Broker: start from a new chat. The deal applies in about 20 seconds.
- Teamwork Graph avatars sometimes say "via Jira" (preview API answers only part of the time); reload or show again later.

### Known issues and limits

- Teamwork Graph: only `BLOCKS` works in `jiraWorkItemHierarchy`, and it fails on about 3 calls in 4; 8 retries, a 15 minute cache, then Jira as the fallback.
- Apps cannot add a request type to a portal group: a real desk needs one manual drag of "Ask for a change" (Setup says so). The sample does not need it.
- Jira never lets a reporter approve their own request, so requester and approver are different people.
- Realtime unavailable: 5 second polling; a 20 second safety poll always runs while waiting on the client.
- Deploy gotchas: Jira is required and Confluence optional in the manifest. If Confluence was installed separately, uninstall that installation before deploying, then install it again. Scope changes need `--approve MAJOR_VERSION_RULE` and `forge install --upgrade` on every product.
- Privacy policy and terms for the distribution form live in a public gist (https://gist.github.com/ashfaqstu/3e112d3ebb7a21256e9f89f73c81485b); same text as the README sections, keep them in step.

### App facts

- **App ID:** `99f8fea9-aee2-4059-a13d-9694d828b2a7`
- **Developer Space:** DoNotMiss (owner: Shawki)
- **Shawki's dev site:** https://one-atlas-l9q7i.atlassian.net, with the development environment installed in Jira
- **Ashfaq's setup (done 18 Dec):**
  - Demo site: https://one-atlas-z4z7v.atlassian.net (expires 2027-03-18).
  - Own Forge environment `ashfaq` (type DEVELOPMENT), set as his CLI default, so Shawki's `development` install is untouched.
  - Installed in Jira on that site. JSM and Confluence come with F1.

### Repo layout

- `manifest.yml`: all planned modules, stubbed.
- One Custom UI app, `static/web`, serves every surface and routes on `context.moduleKey`:
  - `handshake-trade-board`
  - `handshake-scope-panel`
  - `handshake-admin`
  - `handshake-client-view`
- Backend:
  - `src/index.js`: resolvers
  - `src/events.js`: issue trigger + queue consumer
  - `src/actions.js`: Rovo and MCP actions
- Agent prompt: `prompts/scope-broker.txt`.

### Toolchain notes (these cost us time; do not repeat)

- **Versions:** Forge CLI 16.2 needs Node 24.22 or newer.
- **UI build:**
  ```
  cd static/web && npm install && npm run build
  ```
  `.npmrc` sets `legacy-peer-deps=true` because of a react-scripts peer conflict with TypeScript.
- **Deploy and install:**
  ```
  forge lint
  forge deploy -e development --non-interactive
  forge install -e development --site <site> --product jira --non-interactive
  ```
  Run `forge install --upgrade` after a scope change.
- **Function keys** must be 23 characters or fewer, hence the `fn-` action function names.
- **Login:** if `forge whoami` says not logged in after `forge login` (seen on Windows when the CLI runs from a sandboxed tool), set the user environment variables `FORGE_EMAIL` and `FORGE_API_TOKEN` instead.
  - Alternative: keep them in `forge.env` in the repo root (gitignored, never commit it) and load it per shell with `set -a && . ./forge.env && set +a`.
- **Environments:** each person deploys to their own: `forge deploy -e ashfaq` or `-e development` (Shawki).
- **Tests:**
  - `npm test`: unit tests (solver, hash, sample data).
  - `npm run test:integration`: runs the real sample setup against the dev site through shims for `@forge/api` (API token from forge.env) and `@forge/kvs` (in memory), checks the result, then deletes it permanently. Uses HST* keys so it never touches the real sample. In Git Bash set `MSYS_NO_PATHCONV=1`.
- **rovo:mcp (F10):** endpoint `https://mcp.atlassian.com/forge/99f8fea9-aee2-4059-a13d-9694d828b2a7`. Claude Code: `claude mcp add --transport http handshake <endpoint>`, then `/mcp` to sign in. The OAuth consent page lists only sites where the app's tools are switched on, and they are off by default: admin.atlassian.com > Apps > Sites > *site* > Connected apps > Handshake > Details > Tools > "Expose tools to MCP-compatible apps" > Enable tools (community thread 104766). For apps in Jira and Confluence, `app.compatibility` (Jira required, Confluence optional) is the staff-suggested fix for "not allowed to expose its tools" (thread 103670); with it, Confluence is *connected* to the Jira installation, not a separate one, so the old Confluence installation had to be uninstalled before the deploy. If the error appears anyway: Disable tools, then Enable tools once.
- **Teamwork Graph (F9, tested 19 Dec):** API tokens are refused by the TWG endpoint, so test it through the app (self-test `twg` and `affected`). Offline impersonation works for the graph scopes. Operation names must look like `company_operation` (we use `handshake_*`). The curated `jiraWorkItemHierarchy` works with `kinds: [BLOCKS]`; `BLOCKED_BY` and `LINKED` returned "In evaluation not implemented yet", and even BLOCKS returns that error on about 3 calls in 4, with correct data when it answers. Hence 8 retries plus a 15 minute cache of the last good answer. `JiraWorkItem` fields: id, key, summary, assignee (AtlassianUser: accountId, name, email; no picture), status { name }.
- **Who approves when:** Send to client adds the client approver as a request *participant* (they get the email and can open the request) and leaves the Approvers field empty, so JSM shows no Approve button of its own. The tap in the Handshake panel puts the approver on the approval, waits until JSM lists them, and records the approval as them. This is because during testing the client used JSM's own button, which approves without choosing an option (the executor holds that case as "no-choice").
- **Offline impersonation for the client's approval:** `write:servicedesk-request` has `allowImpersonation: true`, so the portal panel records the native approval with `api.asUser(context.accountId)` and no consent prompt. Forge only allows impersonating users who have access to the app: before distribution that means app contributors only (fine for the sample, where the admin plays Olivia); after sharing the install link, everyone on the site.
- **Acting as the app, not the user:** setup calls Atlassian APIs `asApp`. With `asUser` the admin page looped on "User consent was required again after consenting" (the token service returned 401 after consent). Acting as the app also means admins and judges never see a consent prompt. Every setup resolver first checks `moduleKey` is the admin page and that the caller has the Jira ADMINISTER permission.
- **Self-test web trigger (removed 19 Dec, history only):** `curl "<url>?token=<HS_SELFTEST_TOKEN>&action=step&step=<id>&accountId=<id>"` runs a sample step as the app; also `action=status|projects|search|admin|remove`. The URL and token sit in the gitignored `selftest.url` and `selftest.env`. Remove before distribution.
- **Confluence:** v1 space GET is removed (410). Use v2 for spaces and pages (granular scopes `read/write:space:confluence`, `read/write:page:confluence`); the v1 space DELETE still works and is what Remove uses.
- **JSM request type scopes:** creating and deleting request types needs `write:requesttype:jira-service-management` (there is no delete scope).
- **JSM facts learned in F1:** request types made through the API cannot be put in a portal group (no public API) and only have a Summary field; the "Emailed request" type cannot be deleted. Setup tells the admin about the one manual step.
- **Confluence and JSM:** not installed yet. Add the product context and scopes when building F1 and F7, then run `forge install --upgrade`.

## 17. Progress log

- **2026-12-18 (Shawki):**
  - Research and idea selection finished. Handshake (ex-ScopeDeal) locked with its name, tagline and pitch.
  - Private repo created and ashfaqstu invited.
  - Plan.md written.
  - Next: Forge scaffold (section 11, Phase 1).
- **2026-12-18 (Shawki), Handover 1 to Ashfaq.**
  - **Done:**
    - Forge CLI 16.2 installed; Node upgraded to 24.22.3.
    - App `handshake` created in Developer Space DoNotMiss.
    - Manifest covers: projectPage, issuePanel, adminPage, JSM portalRequestDetail, trigger, queue consumer, rovo:agent Scope Broker with 4 actions, rovo:mcp, and app.rovo metadata.
    - The UI shell routes per module.
    - `forge lint` is clean.
    - Deployed to development and installed in Jira on one-atlas-l9q7i. The deploy reported the app as eligible for Runs on Atlassian.
  - **Known gaps:**
    - Everything is a stub.
    - Confluence and JSM are not yet installed.
    - Ashfaq is not yet a Forge contributor: he needs an Atlassian account for his email, then Shawki adds him as Admin at developer.atlassian.com/console/myapps/99f8fea9-aee2-4059-a13d-9694d828b2a7/manage/contributors.
  - **Next:** Phase 2, F1 setup + sample data.
- **2026-12-18 (Ashfaq), Phase 2 start.**
  - Forge CLI upgraded to 16.2.0; demo site one-atlas-z4z7v provisioned; environment `ashfaq` created, deployed and installed in Jira.
  - Fixed: the portal panel had no `unlicensedAccess: [customer]`, so clients could not see it.
  - Interaction decisions agreed (they fill gaps in sections 6 and 7):
    - The client approves with one tap in the Handshake portal panel; the resolver records the native JSM approval as the client (`asUser`, allowed for JSM customers).
    - The plan hash is checked on panel load, on tap and again in the deal executor.
    - After a stale approval the solver drafts fresh options; the PM still presses Send.
    - The PM types the estimate; Scope Broker never suggests hours.
    - The Trade Board updates live through Forge Realtime, with a 3 second poll as fallback.
    - The Trade Board opens Scope Broker with `rovo.open` and the request prefilled.
  - Spike on JSM approvals done (findings in section 9, Known platform notes). Decision: two client roles, Sam the requester and Olivia the approver. Setup lets a judge make their own account the approver.
  - Next: F1.
- **2026-12-19 (Ashfaq), F1 and F2.**
  - F1 now has two paths into the same onboarding steps: *Use with my project* (the real product) and *Try with sample data*.
  - Backend: `src/lib/onboarding.js` (connect, desk, request type, client people, contract), `src/lib/sample.js` + `sample-data.js`, `src/lib/scope.js` + `scope-model.js` (F2 baseline and plan hash), `src/lib/store.js` (all KVS keys). Setup resolvers only answer the admin page.
  - Admin UI (React 18 + Atlaskit): project wizard with the budget fit bar, scope table with optional toggles, desk, client people, contract search, lock; sample panel with a live step checklist and one-click remove.
  - Verified: 11 unit tests; the integration run creates the whole sample on one-atlas-z4z7v (slowest step 11 s, under the 25 s resolver limit), checks tasks, estimates, the Payment form -> Checkout -> Launch chain, baseline hash, request type, Sam's request in approval, Olivia as approver after the Approvers field is set, contract clause 4.2; then deletes it.
  - New scopes deployed (major version 3); app installed in Confluence too.
  - Not yet verified: the admin screens in a browser (the Chrome extension was not connected).
  - Next: click through Setup in the browser (sample and own project), then F3 solver.
- **2026-12-19 (Ashfaq), setup acts as the app.**
  - Admin page hit a consent loop with `asUser`. Setup now acts as the app, guarded by the admin-page and Jira-admin checks (admin true, portal customer false, verified).
  - Confluence moved to API v2; request type scopes added.
  - Sample created on one-atlas-z4z7v as the app through the self-test trigger: NWB (13 tasks), NWBCR desk with only "Ask for a change", NWBCR-1 from Sam waiting for approval, contract page in the [Sample] Northwind Bakery space. Unit and integration tests pass.
  - Next: Ashfaq checks the Setup screens in the browser, then F3 solver.
- **2026-12-19 (Ashfaq), F3 solver.**
  - `src/lib/solver.js` (pure) and `src/lib/trades.js` (live plan, project permission check). Resolvers `board.findTrades` and `board.evaluateSwap` answer only the Trade Board, and only for people who can browse the project.
  - Sample change: Store locator map is now Medium priority (also on the site), otherwise three Low tasks would beat Blog + Newsletter.
  - 31 unit tests pass. Live on NWB the solver returns exactly the journey's four options (Pay USD 360; Swap Blog and Newsletter signup; Swap Blog and pay USD 120; Do it in Phase 2) and blocks Payment form with "Online checkout depends on Payment form."
  - The hash format changed, so NWB was re-locked as baseline v2 (self-test action `lock`).
  - Next: F4 Trade Board.
- **2026-12-19 (Ashfaq), F4 Trade Board.**
  - Backend: `src/lib/proposals.js` (inbox from the client desk, request detail, drafts, Send to client), `src/lib/proposal-model.js` (client-safe copy with neutral option ids; Jest proves no hours, rate, keys or people reach the client). Resolvers `board.overview|request|findTrades|evaluateSwap|send|proposal`, all Trade Board only and project-permission checked.
  - Send to client recomputes the options on the server, stores the proposal with the plan hash and baseline version, sets the Approvers field (looked up by name, cached), posts a public comment, and marks an older sent proposal as superseded.
  - UI: inbox, request with the client's words, scope name (plain rule turns "Can we add X?" into "X") and the PM's estimate, Ask Scope Broker (rovo.open), the balance bar (tips under unpaid work, levels when an option covers it), option cards, Try your own swap with the blocked explanation, Send, sent state with a QR code to the portal request, 5 s status polling until F7 adds Realtime.
  - Verified as the app with the self-test `sendcheck` on a throwaway request: approval pending with the approver, public comment by Handshake, request deleted after.
  - 34 unit tests pass. Next: Ashfaq clicks through the board; then F5 client view.
- **2026-12-19 (Ashfaq), F5 client view and the F6 check.**
  - The options are generated live by the solver from Jira, not stored demo values (shown on NWB with 3, 10, 12 and 40 h requests).
  - `src/lib/client.js`: portal view (state, client-safe options, canChoose only for the approver), approve (approver check, F6 hash check, native JSM approval as the client through offline impersonation, public comment), decline with a note. Resolvers `client.view|approve|decline` take the request key from the Forge context only.
  - F6: the plan hash is checked when the panel loads and on Approve. On a mismatch the proposal is voided with the reason in words (`describePlanChanges` against the plan snapshot stored at send), the Approvers field is cleared so JSM's own Approve button cannot sign stale options, the agency gets an internal comment and the client a public one. The Trade Board shows "Send fresh options".
  - UI: phone-first portal panel with large radio cards, price line in teal or amber, Approve, "None of these work for us", our own handshake mark on the Agreed screen, read-only for anyone who is not the approver.
  - Verified as the app (self-test `clientcheck`): Olivia can choose and Sam cannot; Approve recorded a real JSM approval; a stale proposal was refused, voided, approvers cleared, JSM approval still pending, both comments posted. 35 unit tests pass.
  - Next: Ashfaq runs the journey in the browser and on a phone, then F7 deal executor.
- **2026-12-19 (Ashfaq), F7 deal executor.**
  - `src/lib/deals.js`: one run per approval id (the deal id), progress saved after every step so a retry resumes: Phase 2 version (created if missing), the new work item (estimate, label `scope-added`, Phase 1 or Phase 2 when deferred), a Relates link to the request, swapped tasks to Phase 2 with a comment each, the Confluence annex as a child page of the contract (no hours or rate), an append-only ledger entry, a new baseline version, a public "Done" comment. Re-checks the plan hash first (F6) and **holds** instead of applying when stale or when JSM was approved without a choice; the board offers "Apply anyway" for a stale hold.
  - Queue: the portal approve enqueues immediately; `avi:jira:updated:issue` also enqueues (safety net, and it catches approvals made outside Handshake). Consumer `events.applyDealConsumer`, timeout 120 s.
  - Race fixed: the trigger can run before the panel saves "approved"; a chosen proposal counts as decided, and the final save re-reads the proposal.
  - Board shows applying, then the changes (flash once), the annex link and the new scope version; or the hold reason. The client's Agreed screen shows the applied change in names only.
  - **Reset the sample** (Setup button, `sample.reset`): deletes `scope-added` items, puts every task back to Phase 1 and its planned status and priority, deletes annex pages, re-locks, raises a fresh request from Sam. For video takes and judges. Needs `delete:page:confluence`.
  - Verified live on NWBCR-5: send, native approval empty until the tap, approve as Olivia, the queue applied it (NWB-14 Multilingual support 12 h added and linked; Blog and Newsletter to Phase 2 with comments; annex under the contract; baseline v4; Phase 1 still 100 h = USD 3,000), re-queueing the same approval changed nothing, then reset. NWBCR-1 is held as "no-choice" (approved with JSM's own button before this change).
  - 42 unit tests (7 executor tests: apply, idempotent, resume after failure, stale hold and apply anyway, no-choice hold and release, trigger race).
  - Fresh request for the next run: NWBCR-6. Next: Ashfaq runs the journey in the browser; then F8 Scope Broker.
- **2026-12-19 (Ashfaq), F8 Scope Broker.**
  - `src/actions.js`: `get-scope-baseline` (deal, locked scope, live tasks with dependencies, phase 2 list, and the linked contract as plain numbered lines so the agent quotes clause 4.2 word for word), `find-trades` (the solver's options unchanged, plus what cannot be swapped and why), `explain-trade` (by key or task name), `create-change-request` (sends the options for a named client request; without a key it lists the open requests; actionVerb CREATE so Rovo asks the user to confirm).
  - Every action reads the caller from `context.accountId` (never from model-filled inputs) and checks project browse permission; it refuses without an estimate rather than guessing one.
  - Prompt rewritten (`prompts/scope-broker.txt`): numbers only from actions, the estimate only from the user, options unchanged and in order, the rate is internal, plain short sentences.
  - Requests are now resolved in JSM when their deal is applied, and Reset the sample closes earlier sample requests, so the inbox and the agent only see live requests. Fresh request: NWBCR-7.
  - Verified through the self-test as Ashfaq: clause 4.2 returned, the journey's four options, Payment form blocked with its reason, the no-estimate refusal, the open request list; Sam is refused.
  - Next: Ashfaq tries Scope Broker in Rovo chat from the Trade Board; then F9 Teamwork Graph.
- **2026-12-19 (Ashfaq), F8 checked in Rovo chat.**
  - Works: restated the request (English and French, from Sam's description), quoted clause 4.2 word for word, asked for the estimate, sent the options for NWBCR-7 (proposal 1, approval pending).
  - Found: after sending, the agent invented "the wording sent to the client" (its own text, using the internal word "scope"). Fixed: `sendProposal` returns `clientSees` (the exact comment and client option lines) and the prompt forbids describing the sent text any other way. Client drafts written by the agent must avoid scope, estimate and baseline and are labelled as drafts.
  - Video note: show the agent's send answer only after this fix.
- **2026-12-19 (Ashfaq), F9 Teamwork Graph.**
  - `src/lib/graph.js`: for every task an option would move, the curated `jiraWorkItemHierarchy(kinds: [BLOCKS])` query, as the viewer (offline impersonation, scopes `read:graph:issue:jira`, `read:graph:user:atlassian`), returns the work it blocks in any project and who owns it. Per-task fallback to Jira assignees; retries and cache because the preview service is flaky. Resolver `board.affected`.
  - Trade Board: option cards show "Affects" with avatars and a reason per person ("Online checkout (NWB-7) depends on Payment form") and "via Teamwork Graph" or "via Jira"; the blocked-swap box names who would be held up. Cards render first; people load after.
  - Sample tasks now have owners (designer, developer, content from the people who can be assigned in the project; lead tasks and the no-one-else case go to the admin); Reset the sample assigns them on existing samples. On our site: Kevin Campbell (content), Max Taylor (dev).
  - Not done: feeding graph edges into the solver. The graph's BLOCKS edges are the same Jira links the solver already reads, so it would add nothing but flakiness; the graph's value here is people and cross-project reach.
  - Verified through the self-test: three runs, Payment form blocks Online checkout (Max Taylor), Online checkout blocks Launch and QA (Ashfaq), Blog and Newsletter block nothing, almost all answers from the graph. Fresh request: NWBCR-8.
  - Next: Ashfaq checks the cards in the browser; then F13 issue panel.
- **2026-12-19 (Ashfaq), F13 issue panel and two fixes it exposed.**
  - Trade Board inbox: each request shows its key; closed requests fold under "Show closed" (Ashfaq could not find NWBCR-8 among five identical summaries).
  - `src/lib/panel.js` + `static/web/src/panel/ScopePanel.js`, resolver `panel.status` (scope panel only, project browse check). States: in the agreed scope; added by agreement; agreed for phase 2; moved to phase 2; phase 2; **not in the agreed scope** (created after the lock without an agreement, so the client is not paying for it). Shows estimate, phase, optional or required, the trade check with reasons, and every change agreement that touched the task (date, request, what was agreed, approver, annex link). Ledger entries now record the added task, request summary, proposal number and approver name.
  - Fix: a deal's re-lock used to take every task in the project, so unplanned work silently became agreed. Now it keeps the previous agreed tasks plus the one the deal added (`lockBaseline` `onlyKeys`); Setup's Lock still takes everything, as an admin decision. Jest checks it.
  - Fix: Reset the sample removes every task that is not one of the 13 originals (Ashfaq cannot delete issues in the app-created project) and clears the sample's ledger, so the panel history starts over.
  - Verified live: Payment form "cannot be traded: Online checkout depends on Payment form"; after a deal on NWBCR-11, Blog "moved to phase 2" and the added task "added by agreement", both with the agreement, approver and annex; a task created outside any agreement stayed "not in the agreed scope" through the deal; reset cleaned everything. Fresh request: NWBCR-12.
  - Next: P2 (F10 MCP, F11 ledger page), then ship readiness.
- **2026-12-19 (Ashfaq), F10 MCP in progress.**
  - Actions identify the caller from `context.accountId`, `principal.accountId` or `actorAccountId` (logged by field name) and refuse when none is present.
  - Claude Code consent page showed an empty Site list: tools were not yet enabled for the site (thread 104766).
  - Added `app.compatibility` (Jira required, Confluence optional); uninstalled the separate Confluence installation, deployed, reconnected Confluence to the Jira installation (now one installation, "Jira (required)"). Verified the contract still reads from Confluence and the sample data is intact.
  - Next: Ashfaq enables the tools in admin, connects Claude Code, tries a tool call.
  - Done: after enabling the tools, Claude Code connected and called a Handshake tool successfully; the log shows the MCP caller arrives as `context.accountId`, so the per-person project check applies. Next: F11 ledger page.
- **2026-12-19 (Ashfaq), F11 deal ledger.**
  - Trade Board has Requests | Ledger tabs. Ledger: one hero figure "Extra work paid for or traded" (added hours x rate for pay, swap and mix: the work that used to go unpaid), a KPI row (paid by the client with the new price, hours traded, planned for phase 2, given as goodwill with the count), then every entry with date, request, outcome, added, traded, paid, approver and annex link. Built to the dataviz stat-tile rules (one hero figure, sentence-case labels, proportional digits in tiles, tabular digits in the table, text in text colours).
  - Goodwill exceptions (new): "Do it as goodwill instead" on a request; a reason is required; adds the work at no charge (labels `scope-added`, `goodwill`), links it, records the absorbed money and the reason in the ledger, re-locks the scope with only that task added, tells the client the price stays, resolves the request. The issue panel shows "Goodwill: <reason>" in the history.
  - `ledgerTotals` and the goodwill reason rule are unit tested (44 tests).
  - Verified live: goodwill on NWBCR-13 (Favicon, 1 h, USD 30, with reason) and a mix deal on NWBCR-12 (USD 360 covered, USD 120 paid, 8 h traded, price USD 3,120). The data is left in place for Ashfaq to look at; Reset the sample clears it.
  - Next: ship readiness (remove the self-test, distribution and install link, JUDGES.md, clean-site run, raw walkthrough, Handover 2).
- **2026-12-19 (Ashfaq), Handover 2 to Shawki.**
  - **Done:** F1 to F11 and F13 (F12 cut). README rewritten; JUDGES.md written; HANDOVER.md rewritten for Phase 3. Self-test web trigger and its secret removed. 44 unit tests and the integration run pass. A final live golden journey on one-atlas-z4z7v passed: send, stale tap refused ("Blog moved to In Progress"), fresh options, approve, deal applied (task added, Blog and Newsletter to Phase 2, annex, ledger USD 360 covered, price USD 3,000), panel history; then reset.
  - **Open before the baton moves:** distribution sharing and install link (developer console), clean-site run from the install link, raw walkthrough recording, install swap in thread 103885.
  - **Known issues:** Teamwork Graph preview flakiness (retries, cache, Jira fallback); the one manual portal-group step on real desks; 5 s polling instead of Realtime; the ledger screen not yet clicked through in a browser.
  - **Deploy state:** `ashfaq` environment v-latest on one-atlas-z4z7v (Jira required, Confluence connected); `development` on one-atlas-l9q7i still the Phase 1 scaffold; `production` deployed with the finished app on 19 Dec (version 2.0.0, Runs on Atlassian eligible), not installed anywhere yet.
  - **App ID:** `99f8fea9-aee2-4059-a13d-9694d828b2a7`. Install link: not yet (needs distribution sharing).
  - Distribution form: privacy policy and terms point to a public gist, https://gist.github.com/ashfaqstu/3e112d3ebb7a21256e9f89f73c81485b (the private repo's README link failed Atlassian's 200 OK check). Same text as the README sections.
- **2026-12-19 (Shawki), dev site upgraded and golden journey run.**
  - `development` deployed (version 3) and upgraded on one-atlas-l9q7i; Confluence connected to the Jira installation.
  - Full JUDGES.md journey passed in the browser on one-atlas-l9q7i: sample created (11 steps), the four expected options at 12 h, balance bar levels on a card, Payment form swap refused, Scope Broker quoted clause 4.2 and gave the same four options, send with QR, client view with plain options, approve, deal applied (NWB-14 added, Blog and Newsletter to Phase 2, annex under the contract, ledger USD 360 covered, panel history on Blog). Ledger screen now checked in a browser.
  - Stale demo passed: after Reset, sending, and moving Blog to In Progress, the client view showed "These options are out of date" on load (before any tap) and the Trade Board showed "Blog moved to In Progress" with Send fresh options. Blog moved back, sample reset (fresh request NWBCR-3).
  - Distribution: sharing is already on (Ashfaq). The install link still has to be copied into JUDGES.md by hand.
  - Polish found: (1) with the Rovo chat panel open, the narrow Trade Board overlaps the request title and "Client requests"; (2) the request list says "just now" while the header says "2 min ago"; (3) Handshake setup opens on the two choice cards even when the sample exists, so Reset needs an extra click; (4) mouse-wheel scrolling inside the Trade Board sometimes does not move it until a reload.
- **2026-12-19 (Shawki, with Claude), Phase 3 redesign, live updates and gadget.**
  - Brand kit applied (poster.png): `BrandMark` (two linked diamonds), ink primary buttons (`Btn`), brand orange for the product and selection, green for agreed, shared `PageHeader`, five-step `JourneyTrack` on each request, numbered step titles, staggered card entrance and a join animation on agreement; all motion off under prefers-reduced-motion. New app icon.
  - Forge Realtime (`@forge/realtime` 1.0.3): `src/lib/live.js` publishes on every proposal and deal save (global channels, publish and subscribe tokens signed in the backend); resolvers `board.live` and `client.live` hand out subscribe tokens after their usual checks. Trade Board shows a Live badge; polling stays as a fallback (5 s without Realtime, 20 s safety net with it). Verified: the client's approval reaches the open request in under 6 s and the client view updates to applied without a reload.
  - `jira:dashboardGadget` "Handshake scope health" with resolver `gadget.summary` (only projects the viewer can browse). Verified on dashboard "Handshake demo" (id 10100) on one-atlas-l9q7i.
  - Fixes from the walkthrough: sticky inbox only on wide layouts (no overlap with the Rovo panel), a 30 s clock so times agree, setup opens on the sample when it exists and leads to the Trade Board, scrolling verified.
  - Development deployed as 3.3.0 (minor, no new scopes). Production not yet updated: waiting for Shawki's human review (HANDOVER.md section 0).
- **2026-12-20 (Shawki, with Claude), negotiation.**
  - Balance bar: the right pan is one box with a split strip (released green, paid orange) and a legend, replacing the overlapping fill box.
  - Offer builder (step 3): the agency picks which options to send, changes prices (solver figure kept as `suggestedPrice`), adds terms (max 300 characters, shown to the client and written into the annex), and can add its own swap. `sendProposal` takes `picks` and `customKeys`; every option is still recomputed on the server.
  - Negotiation: one open offer per proposal (`proposal.offers`), client offers (`client.offer`), agency accept / counter / decline (`board.acceptOffer`, `board.counterOffer`, `board.declineOffer`, `src/lib/negotiation.js`), client accepts or declines a counter (`client.answerCounter`). A client offer is binding: accepting it records the native JSM approval in the client's name through the shared `recordApproval`. Every step is a public comment. Live on both sides through the existing Realtime channels.
  - Ledger and annex: `suggestedUSD`, offer count and terms per entry; annex "Negotiated" and "Terms" rows; a discount below the suggestion is not counted as covered work (`negotiatedOffUSD`). Scope Broker prompt can suggest a counter from the numbers given and draft terms.
  - Verified in the browser on one-atlas-l9q7i (dev 3.6.0): agency edits price to 400 with terms, client 250, agency 320, client 300, agency accepts (NWBCR-6, agreed 300 after 3 offers, annex and portal trail checked); client 250, agency 330, client accepts (NWBCR-7); default path unchanged (NWBCR-8, swap approved). Sample reset, fresh request NWBCR-9. Tests 51/51, lint clean.
- **2026-12-20 (Shawki, with Claude), final checks and repo finalized.**
  - Browser-tested the remaining paths on NWBCR-9: the agency's own swap (Instagram feed + Store locator map, USD 90) added to the offer and applied to Jira; terms drafted by Scope Broker; Scope Broker counter suggestion (used only the given numbers); agency Decline with a reply; client offer again; agency counter; client Decline of the counter; client approval of the own swap.
  - Fixes from that run: the own swap card says "Add to your offer"; clear notices on both sides after a decline; the terms prompt now quotes the client's words and forbids added facts (Scope Broker had invented a third language); unused argument removed in `actions.js`.
  - Rules re-read (codegeist2026.devpost.com/rules): added `skills/handshake/SKILL.md`, an open-source skill for third-party agents using the MCP tools (the MCP bonus welcomes skill.md files). HANDOVER.md retired; its open items and tips moved to section 16. A private email address removed from this file.
- **2026-12-20 (Shawki, with Claude), production and clean-site run.**
  - Production deployed (2.1.0, then 2.2.0 with the Rovo check); development 3.8.0. Install link added to JUDGES.md.
  - Clean-site run on a new developer site (handshake-judge-test) from the install link: install with Confluence, no consent prompt, setup from gear > Marketplace apps, sample in 11 steps, the four expected options, Payment form refused with the Teamwork Graph line, send, client approval, deal applied live on both screens, negotiation (USD 400 with terms, offer 250, counter 330, accepted, agreed at 330 after 2 offers), stale approval refused with fresh options, scope panel, gadget on a new dashboard. All passed.
  - Found on the clean site and fixed: Rovo is off on a brand-new site, and Ask Scope Broker did nothing; the Trade Board now checks `rovo.isEnabled()` and says how to turn Rovo on. JUDGES.md: tick Confluence in the install dialog, turn on Rovo, the Handshake tab may sit in the tab row or under More, the scope panel may need the work item's apps button once (new screenshot), the gadget panel opens by itself.
  - Not verified on the clean site: Scope Broker itself. That site has no Rovo app at all (org Rovo access already allows all apps); adding Rovo needs a paid Teamwork Collection trial, so it was not done (decision 20 Dec: the video shows Scope Broker on the dev site). Verified on the dev site. App renamed to "Handshake" with the pitch as description in the developer console.
- **2026-12-22 (Shawki), video and Devpost story.**
  - Final video edited by Ashfaq from the v7 cut and the mascot animations, public on YouTube: https://youtu.be/6m9M_PR7PsM (4:32).
  - `submission/story.md`: the Devpost story and every form field (pitch, category, technology requirement, three bonus write-ups, testing instructions).
  - `submission/media/`: four posters (numbers, architecture, flow, comparison; HTML sources in `posters/`, rendered at 2x with headless Chrome) and nine product GIFs cut from the final video. All hosted in the Panaroma folder "Handshake"; links in `submission/media/hosted.json`, all checked 200.
  - README: demo link, GIF, sourced numbers, architecture poster.
  - Repo made public. Gallery images (3:2) in `submission/media/gallery/`. Short install link: https://ahammadshawki8.github.io/panaroma/handshake/ (redirect page in Panaroma).
  - **Submitted on Devpost** (22 Dec): Apps for Business Teams, bonus prize Best app with Atlassian MCP (the form allows one bonus prize).

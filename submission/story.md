# Handshake: turn every scope change into a handshake

**Handshake helps agencies and their clients agree on a fair trade for extra work in minutes, then updates the Jira plan and the contract by itself.**

When a client on a fixed-price project asks for "one more thing", Handshake reads the agreed scope in Jira and offers fair ways to fit it in: pay for it, swap it for optional work that has not started, move it to phase 2, or a mix. The client picks one on their phone in the Jira Service Management portal, or makes a counter-offer. Once both sides agree, the deal applies itself to Jira, Confluence and a deal ledger. A Rovo agent explains the options and quotes the contract, Teamwork Graph shows who each option affects, and any MCP agent can use the same tools. Deterministic code sets every price.

- **Demo video:** https://youtu.be/6m9M_PR7PsM
- **Code:** https://github.com/ahammadshawki8/handshake (MIT licence)
- **Built on:** Atlassian Forge, with Jira, Jira Service Management, Confluence, Rovo, Teamwork Graph and the Atlassian MCP server. Eligible for Runs on Atlassian.
- **Category:** Apps for Business Teams. **Bonus prizes:** Best Agents, Best app with Atlassian MCP, Best apps with Teamwork Graph integration.

> **Try it in about 20 minutes, with no data of your own**
> 1. Install Handshake from the install link in [JUDGES.md](https://github.com/ahammadshawki8/handshake/blob/main/JUDGES.md) and tick Confluence.
> 2. Open **Handshake setup** (gear > Marketplace apps) and click **Try with sample data**. Eleven steps create a USD 3,000 bakery website project, a client desk, a contract and a client request.
> 3. Open the **Trade Board**, type **12** hours, and see four fair options. Try to swap **Payment form**: Handshake refuses and says why.
> 4. Send the options and approve one as the client in the portal (or offer a different amount). Watch Jira, Confluence and the ledger update by themselves.
> 5. **Reset the sample** gives you a fresh request for the next run.

---

## "So often we give away free service"

Damian Papworth, an agency coach, says it plainly on Globital TV: [agencies minimise their value "just to get a project complete"](https://www.youtube.com/watch?v=hBuXh_PBshs), because the invoice has to go out. Michael Wark, an agency CFO, names the reason it keeps happening: agencies cannot [spot the scope creep or push back, "because we don't have the systems to prove it"](https://www.youtube.com/watch?v=jHOr6qzFlpQ).

Picture Nourin, a developer at a small agency. Her team is building a USD 3,000 website for Northwind Bakery. Halfway through, the bakery owner writes: "Our customers speak French. Can we add multilingual support?" It is about twelve hours of work. Nourin knows the contract does not include it. She also knows the client is happy, the launch is close, and asking for money feels like picking a fight. So the agency does what most agencies do. It says yes, the team works the extra hours for free, and the decision lives in an email that never reaches the Jira plan.

On the other side of that email, the bakery owner does not want a surprise bill either. They just want to know their options, in plain words, before anyone starts working.

**We built Handshake for both of them: the agency that keeps giving work away, and the client who deserves a clear, fair choice.**

## Inspiration

- **Scope creep is the normal case, not the exception.** [52% of projects experienced scope creep](https://www.pmi.org/learning/library/scope-creep-rising-11308) in PMI's Pulse of the Profession survey.
- **Agencies pay for it every month.** In Ignition's survey of 273 agency leaders, [57% lose USD 1,000 to 5,000 a month on unbilled work](https://www.ignitionapp.com/news/2025-agency-pricing-cashflow-report).
- **Most never charge for it.** The same report found that [78% rarely or only sometimes charge for out-of-scope work](https://www.ignitionapp.com/news/2025-agency-pricing-cashflow-report).
- **Agencies are asking Atlassian for this.** An agency with about 800 clients asked the Atlassian Community [how to manage client change requests in Jira Cloud](https://community.atlassian.com/forums/discussion/3174281/change-request-management). Teams describe exporting budgets to spreadsheets and [approving changes by email because the client does not use Jira](https://community.atlassian.com/forums/discussion/3321180/how-do-you-show-budget-and-get-change-approvals-from-a-client-who-doesnt-use-jira).

Existing scope tools record that a change happened. That tells you money leaked; it does not stop the leak. So we asked a different question: **what if the change request itself carried the fair answers, and both sides could agree on one in minutes, inside the tools they already use?**

![Three numbers: 52% of projects experienced scope creep; 57% of agencies lose USD 1,000 to 5,000 a month on unbilled work; 78% rarely or only sometimes charge for out-of-scope work](https://ahammadshawki8.github.io/panaroma/files/729ed7fe-bf2c-4b48-bb01-15ff97e25bf8.png)
*The problem in three numbers, with sources.*

## What it does

Handshake follows one request from the client's message to a signed change, in five steps.

![Flow poster: the client asks, fair options, the agency's offer, negotiate, the deal applies itself; plus the stale-approval check and a real run](https://ahammadshawki8.github.io/panaroma/files/8e1e49ff-f48a-476a-8693-5960c949344d.png)
*One request, one handshake.*

**1. The client asks, in their own words.** The client raises a request in the Jira Service Management portal: "Can we add multilingual support?" The client never needs a Jira licence.

**2. Scope Broker reads the contract.** On the **Trade Board** in Jira, the agency opens Scope Broker, our Rovo agent. It restates the request, finds the matching clause in the Confluence contract and quotes it word for word ("Clause 4.2: multilingual work is not included"), then asks the agency for the estimate. It never guesses hours.

![Scope Broker in Rovo chat quoting clause 4.2 from the Confluence contract next to the Trade Board](https://ahammadshawki8.github.io/panaroma/files/3876fbbb-dd5b-4051-8dd4-0cd3de68a446.gif)
*Scope Broker quotes the exact contract clause and asks for the estimate.*

**3. Fair options appear, and unsafe trades are refused.** The agency types 12 hours. The trade solver reads the live Jira plan and returns four options: **pay USD 360**, **swap Blog and Newsletter signup** (exactly 12 hours of optional, unstarted work), **swap Blog and pay USD 120**, or **do it in phase 2**. The **balance bar** tips when work is added and levels when an option covers it. Each card shows who the change affects, from Teamwork Graph. If the agency tries to swap **Payment form** by hand, Handshake refuses and explains why: Online checkout depends on it.

![Trade Board with the balance bar and four fair option cards](https://ahammadshawki8.github.io/panaroma/files/f13b3e5c-b85b-46f7-8fbe-91f36959a9b3.gif)
*Four fair options from the live plan, with the balance bar.*

![Trying to swap Payment form: Handshake refuses because Online checkout depends on it](https://ahammadshawki8.github.io/panaroma/files/5fde60f4-3805-41ad-aa15-eaece6e3f26b.gif)
*Unsafe swaps are refused with the reason and the people who would be held up.*

**4. The agency builds its offer.** The agency chooses which options the client sees, can change any price (Handshake keeps its own figure as the guide), adds terms in its own words, or builds its own swap. Send to client posts a public comment and shows a QR code for the phone.

![Building the offer: a new price, terms, then Send to client with a QR code](https://ahammadshawki8.github.io/panaroma/files/aa7e7abe-b66d-4676-8e71-4bd68ba8009f.gif)
*The agency sets its own price and terms, then sends.*

**5. Both sides negotiate, live.** The client sees plain options with the price difference only: no hours, no rates, no internal words. They approve one with a tap, or offer a different amount. The agency accepts, counters or declines on the Trade Board, for as many rounds as it takes. Both screens update by themselves.

![Client portal view: plain options, and an offer of USD 250](https://ahammadshawki8.github.io/panaroma/files/66854406-b6d1-4936-8003-c202f209522a.gif)
*The client sees simple choices and can make an offer.*

![The agency counters at USD 330 and the client accepts](https://ahammadshawki8.github.io/panaroma/files/bc999ca6-e77f-40e0-b74f-ff915c0fab98.gif)
*Counter, accept: the deal is agreed in the client's name.*

**6. The deal applies itself.** The agreement is recorded as a native Jira Service Management approval in the client's name. Handshake adds and estimates the new task, moves swapped tasks to phase 2 with a comment, writes a change agreement page under the contract in Confluence with the negotiated price and terms, adds a ledger entry, and locks the agreed scope again. The scope panel on each task and the **Scope health** dashboard gadget show the new state.

![The deal applied: the new task in Jira, the change agreement in Confluence, the ledger and the gadget](https://ahammadshawki8.github.io/panaroma/files/23db746a-6291-4e76-bdd9-376eba7374ef.gif)
*Jira, Confluence, the ledger and the dashboard, all updated without a click.*

**7. Stale approvals are refused.** If the plan changes while the client is deciding (say, a developer starts the Blog), the client's approval is refused, both sides are told exactly what changed, and fresh options are ready. Nobody can agree to trade work that is already being done.

![A developer starts the Blog; the client's approval is refused and fresh options are offered](https://ahammadshawki8.github.io/panaroma/files/a4b83495-2ce4-48e6-b893-c9340852fb36.gif)
*The plan changed, so the old deal is refused and fresh options are made.*

**Also in the box:** a per-task **scope panel** that flags work nobody agreed to, a **deal ledger** (paid, traded, deferred, given as goodwill, and what was given up in negotiation), **goodwill exceptions** with a required reason, and **Use with my project** for real Jira projects, not only the sample.

## A real run

This is the run in our video, on our Codegeist site, with nothing staged:

- The client asks for multilingual support. The agency estimates **12 hours**.
- The solver returns **four options** in the order above. Swapping Payment form is refused: "Online checkout depends on Payment form."
- The agency sends the pay option at **USD 400** with a terms line. The client offers **USD 250**. The agency counters at **USD 330**. The client accepts.
- The native approval is recorded as the client. **About 20 seconds later**, the multilingual task is in Jira with its estimate, the change agreement page with the negotiated price and terms is in Confluence, the ledger shows the deal, and the scope is locked again. The client's approval reaches the agency's open Trade Board **in under 6 seconds** through Forge Realtime.
- From Claude Code, the same question through the Atlassian MCP server returns the same four options and the same refusal, in seconds.

![Claude Code calling Handshake through the Atlassian MCP server and getting the four fair trades](https://ahammadshawki8.github.io/panaroma/files/25a20d8b-a2a0-4ede-8396-7b7e08a8d98a.gif)
*Any MCP agent gets the same answers, from the same deterministic code.*

## How we built it

![Architecture: where people work (agency PM, client, Scope Broker, any MCP agent), Handshake on Forge (solver, stale-proof approval, negotiation, deal executor, KVS, Realtime), and the Atlassian products it changes](https://ahammadshawki8.github.io/panaroma/files/dea3f1bb-b885-4537-97db-57199843245d.png)
*One Forge app. People ask in their own tools; deterministic code decides; Atlassian products change themselves.*

Handshake is a single Forge app with one Custom UI front end (React and Atlaskit design tokens, light and dark) that serves every surface and routes on the module it is rendered in. Node resolvers sit behind the Forge bridge. There are no outside servers.

### Jira

Four Jira modules: the **Trade Board** (`jira:projectPage`), the **scope panel** (`jira:issuePanel`), **Handshake setup** (`jira:adminPage`) and the **Scope health** gadget (`jira:dashboardGadget`). Handshake reads the plan (estimates, status, priority, "blocks" links, versions) and writes back the new task, the `Phase 2` version, links and comments.

### Jira Service Management

The client view is a `jiraServiceManagement:portalRequestDetail` panel with unlicensed customer access, built phone first. The client's tap records a **native JSM approval** in the client's own name, through offline impersonation of `write:servicedesk-request`, so the agreement lives where any service team expects it. Every offer and counter is a public comment, so the trail is complete even without Handshake.

### Confluence

Setup links the contract page. Handshake reads it as numbered lines so Scope Broker can quote a clause word for word, and writes a **change agreement page** under the contract for every deal, with the negotiated price and terms but never hours or rates.

### Rovo: the Scope Broker agent

A `rovo:agent` with four reusable `action` modules: `get-scope-baseline`, `find-trades`, `explain-trade` and `create-change-request`. Its prompt forbids inventing numbers: prices and hours come only from the actions, the estimate only from the user, and options are passed on unchanged and in order. Each action reads the caller from the Forge context (never from model-filled inputs) and checks project permission. `create-change-request` uses the CREATE verb, so Rovo asks the user to confirm before anything reaches a client.

### Atlassian MCP

The same four actions are exposed through `rovo:mcp`, with `app.rovo` metadata. Claude Code, Cursor and other MCP clients get the same answers as Rovo, from the same code, with the same permission checks. We ship an open-source [SKILL.md](https://github.com/ahammadshawki8/handshake/blob/main/skills/handshake/SKILL.md) that teaches third-party agents how to use the tools safely.

### Teamwork Graph

For every task an option would move, Handshake runs the curated `jiraWorkItemHierarchy` query as the viewer and shows the work it blocks, in any project, and who owns it: "Online checkout (NWB-7) depends on Payment form", with the owner's name. It shows on every option card and in the refusal box. Retries and a short cache keep the cards fast, with Jira assignees as the fallback.

### Forge platform

- **Trigger and queue:** an issue trigger and the portal approval both enqueue the deal; a queue consumer applies it.
- **Forge KVS:** locked scope versions, proposals, deals and an append-only ledger.
- **Forge Realtime:** both screens update live, with polling as a safety net.

### The engineering that makes it trustworthy

- **A deterministic trade solver.** A candidate task must be optional, unstarted and outside phase 2, and it takes its whole dependency closure with it. The solver searches subsets within a 10% tolerance, scores them by client value lost (from Jira priority) plus the hour gap, keeps only Pareto-optimal options, and returns at most four. It can also explain any blocked swap as a dependency chain.
- **Stale-proof approvals.** A SHA-256 hash of the plan is stored when options are sent and checked again on panel load, on the client's tap and inside the deal executor. On a mismatch the proposal is voided with the reason in words.
- **Exactly-once deals.** The executor runs once per approval id, saves progress after every step, and resumes after a failure. Running the same approval twice changes nothing.
- **The client never sees internal data.** A tested client-safe copy guarantees that no hours, rates, task keys or internal people reach the portal.
- **Tested.** 51 unit tests cover the solver, the plan hash, client-safe copy, negotiation and the deal executor, and an integration run builds the real sample on a live site, checks it, and removes it.

### Privacy by design

Handshake sends no data outside Atlassian and is eligible for **Runs on Atlassian**. Setup acts as the app, so admins see no consent prompts, and every setup resolver checks the Jira admin permission first. Sample data is labelled `[Sample]` and removed in one click.

## Challenges we ran into

- **Getting the client's approval into native JSM.** JSM never lets a reporter approve their own request, and approval steps cannot be built through the API. We used the stock approvals workflow, split the client into a requester and an approver, and record the approval in the approver's name through offline impersonation. The result is a real JSM approval, made with one tap in our panel.
- **Keeping AI away from money.** An early agent draft described the sent offer in its own words. We made `create-change-request` return exactly what the client sees, and the prompt now forbids any other description. Every number on screen comes from Jira and the solver.
- **Exposing tools to MCP from a Jira and Confluence app.** We moved to `app.compatibility` (Jira required, Confluence optional) so Confluence connects to the Jira installation, then verified the full round trip from Claude Code.
- **A preview Teamwork Graph service.** We added retries, a 15 minute cache of the last good answer and a Jira fallback, so option cards always render first and people fill in after.
- **Approvals that race the trigger.** The issue trigger can fire before the panel saves the client's choice. A chosen proposal now counts as decided, and the final save re-reads the proposal, so a deal is never applied twice or missed.

## Accomplishments that we're proud of

- **Six Atlassian capabilities working as one product:** Jira, Jira Service Management, Confluence, Rovo, Teamwork Graph and the Atlassian MCP server, in one Forge app with 13 modules.
- **A complete loop, not a dashboard.** From the client's message to a replanned Jira project and a signed Confluence agreement, with negotiation in between.
- **Verified on a clean site.** A judge-style run from the install link on a brand-new site passed end to end: sample in 11 steps, four options, refusal, send, approval, negotiation to USD 330, stale refusal, scope panel and gadget.
- **51 unit tests and a live integration run.**
- **Zero egress:** eligible for Runs on Atlassian.
- **A real video with real people:** our own agency developer and client, on our own Codegeist site.

## What we learned

- **The fair answer is a computation, not a conversation.** Once the plan, the dependencies and the rate are in Jira, the options are a search problem. AI is most useful explaining them, not inventing them.
- **Meet each person where they already work.** The agency lives in Jira, the client in a portal on a phone, the contract in Confluence. Handshake did not need a new tool; it needed to connect three existing ones.
- **Native beats custom.** Recording the agreement as a real JSM approval and a real Confluence page means the record survives even if someone never opens Handshake.
- **Trust comes from refusals.** Judges, clients and agencies believe the options more when they see Handshake say no, with a reason.

## What's next

- **Marketplace listing**, building on the Runs on Atlassian eligibility and the privacy and terms already in the repo.
- **Retainers and time-and-materials:** the same trade engine with monthly hour budgets.
- **Portfolio view** for agency owners: money recovered and goodwill given, across every client.
- **More languages for the client view**, since the client is often not an English speaker.
- **Signed agreements** through e-signature apps that already live in the Atlassian ecosystem.

## Why Handshake deserves Apps for Business Teams

- **Technological implementation:** a deterministic solver, stale-proof SHA-256 approvals, an exactly-once deal executor, live updates, native JSM approvals, 51 unit tests, and the options are generated live from any Jira plan, not a hardcoded demo path.
- **Design:** a complete product for both sides: a calm Trade Board with the balance bar for the agency, a phone-first portal view in plain words for the client, a scope panel, a ledger and a gadget, in Atlaskit tokens, light and dark.
- **Potential impact:** a specific audience (agencies on fixed-price projects and their clients), a sourced problem (57% lose USD 1,000 to 5,000 a month), and a demo that turns a free 12 hour request into an agreed USD 330 deal in minutes.
- **Innovation:** existing scope tools log changes. Handshake negotiates them: it finds valid trades, lets both sides agree, and applies the result to the plan and the contract.
- **Presentation:** one golden journey, played by a real agency developer and client, with every sponsor technology shown working in the video.

**Bonus prizes.** Best Agents: Scope Broker is a `rovo:agent` with four reusable `rovo:action` tools that other agents can invoke. Best app with Atlassian MCP: the same tools through `rovo:mcp`, plus an open-source SKILL.md. Teamwork Graph: every option shows who it affects through a curated graph query.

## What makes Handshake different

![Comparison: the usual way (email, spreadsheet, scope log) against Handshake](https://ahammadshawki8.github.io/panaroma/files/96eda080-37d7-4831-a5c3-1ee7463751a8.png)
*Not a scope log. A deal room.*

- **Not a chatbot wrapper.** Rovo explains; deterministic, tested code decides every option and every price.
- **Not a tracker.** It does not stop at "a change happened". It closes the deal and applies it.
- **Not one-sided.** The client gets a real voice: options, offers and counters, on a phone, without a Jira licence.
- **Not fragile.** Stale approvals are refused, deals run exactly once, and the record lives in native Jira, JSM and Confluence objects.

## Research and sources

- PMI, "Scope creep rising", Pulse of the Profession 2018: https://www.pmi.org/learning/library/scope-creep-rising-11308
- Ignition, 2025 Agency Pricing and Cash Flow Report (273 agency leaders): https://www.ignitionapp.com/news/2025-agency-pricing-cashflow-report
- Damian Papworth on Globital TV, "Digital Agency Owner: Stop Giving Away Free Service": https://www.youtube.com/watch?v=hBuXh_PBshs
- Michael Wark, agency CFO, interview: https://www.youtube.com/watch?v=jHOr6qzFlpQ
- Digiday, "Confessions of a freelance creative on the rise of scope creep", 10 June 2021: https://digiday.com/marketing/it-can-easily-spin-out-of-control-confessions-of-a-freelance-creative-on-the-rise-of-scope-creep
- Atlassian Community, "Change request management", 12 January 2026: https://community.atlassian.com/forums/discussion/3174281/change-request-management
- Atlassian Community, "How do you show budget and get change approvals from a client who doesn't use Jira": https://community.atlassian.com/forums/discussion/3321180/how-do-you-show-budget-and-get-change-approvals-from-a-client-who-doesnt-use-jira
- Atlassian Support, "What are approvals?" (portal customers approve without an agent licence): https://support.atlassian.com/jira-service-management-cloud/docs/what-are-approvals/
- Open-source foundations: React, Atlaskit design tokens, Jest, Babel, and the Forge SDKs (`@forge/api`, `@forge/resolver`, `@forge/kvs`, `@forge/events`, `@forge/realtime`).
- Video media: handshake clip from Mixkit, QR scan clip from Pexels, music "Piano Reflections" by Ahjay Stelino (Mixkit licence).

## Built with

forge, jira, jira-service-management, confluence, rovo, rovo-agent, rovo-actions, atlassian-mcp, teamwork-graph, forge-custom-ui, forge-kvs, forge-realtime, forge-events, react, atlaskit, javascript, node.js, jest, graphql

## Team

- **Ahammad Shawki** (`ahammadshawki8`): product, planning, finishing the app end to end, design, the video and the story.
- **Mohammad Ashfaqul Hasan** (`ashfaqstu`): built the product end to end, the install and test guide, and the final video edit.

**Handshake. Turn every scope change into a handshake.**

---

# Devpost form fields

**Elevator pitch (176 characters):** Agencies lose money doing unpaid extra work for clients. Handshake helps both sides agree on a fair trade in minutes, then updates the Jira plan and the contract automatically.

**Category:** Apps for Business Teams. Handshake gives agency account leads and project managers (a business team) the context to act decisively on client change requests: the live plan, the contract clause and who is affected, in front of them in Jira, with a fair deal the client can approve on a phone.

**Bonus prizes:** Best Agents, Best app with Atlassian MCP, Best apps with Teamwork Graph integration (a submission can win one bonus prize).

**How it meets the main technology requirement:**
- Built entirely on Atlassian Forge (manifest with 13 modules, Custom UI, Node resolvers), eligible for Runs on Atlassian.
- **Jira:** `jira:projectPage` (Trade Board), `jira:issuePanel` (scope panel), `jira:adminPage` (setup), `jira:dashboardGadget` (Scope health); reads estimates, status, priority, links and versions; writes tasks, the Phase 2 version, links and comments.
- **Jira Service Management:** `jiraServiceManagement:portalRequestDetail` client view for unlicensed customers; native approval recorded in the client's name; public comments.
- **Confluence:** reads the contract; writes a change agreement page per deal.
- **Rovo:** `rovo:agent` Scope Broker with four reusable `action` modules.
- **Atlassian MCP:** `rovo:mcp` exposes the same four tools; open-source SKILL.md.
- **Teamwork Graph:** curated `jiraWorkItemHierarchy` query for "who is affected".
- **Forge platform:** `trigger`, `consumer` with a queue, KVS, Realtime.

**Bonus write-up, Best Agents:** Scope Broker is a `rovo:agent` with four reusable `action` modules (`get-scope-baseline`, `find-trades`, `explain-trade`, `create-change-request`) that any Rovo agent can invoke as tools. It quotes the contract clause from Confluence, explains each option, drafts client terms and suggests counter-offers, but it can only pass on numbers that come from Jira and the deterministic solver. Actions take the caller from the Forge context and check project permission; sending to a client uses the CREATE verb so Rovo asks for confirmation.

**Bonus write-up, Atlassian MCP:** the same four tools are exposed through `rovo:mcp` (with `app.rovo` metadata), so Claude Code, Cursor and other MCP clients get exactly the answers Rovo gets, with the same permission checks. The repo includes an open-source skill, `skills/handshake/SKILL.md`, that users can add to third-party agents. The video shows Claude Code getting the four fair trades for a 12 hour request through the Atlassian MCP server.

**Bonus write-up, Teamwork Graph:** for every task an option would move, Handshake runs the curated `jiraWorkItemHierarchy` query (BLOCKS) as the viewer and shows the work it blocks in any project and its owner, on each option card and in the refusal box ("Online checkout (NWB-7) depends on Payment form", with the owner). Scopes: `read:graph:issue:jira`, `read:graph:user:atlassian`.

**Testing instructions:** see [JUDGES.md](https://github.com/ahammadshawki8/handshake/blob/main/JUDGES.md). Install link: in JUDGES.md, section 2 (tick Confluence in the install dialog). Requirements: an Atlassian Cloud site with Jira, Jira Service Management and Rovo (a Codegeist developer site has all three); Confluence recommended; site admin. Steps: Handshake setup > Try with sample data; Trade Board > type 12 > four options; try swapping Payment form (refused); Send to client; approve or offer as the client in the portal; watch Jira, Confluence and the ledger update; optional stale demo and MCP steps are in JUDGES.md. Reset the sample gives a fresh request for every run.

**Try it out links:** https://github.com/ahammadshawki8/handshake, https://github.com/ahammadshawki8/handshake/blob/main/JUDGES.md

**Video:** https://youtu.be/6m9M_PR7PsM

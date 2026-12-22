# Handshake

**Turn every scope change into a handshake.**

Agencies lose money doing unpaid extra work for clients. Handshake helps both sides agree on a fair trade in minutes, then updates the Jira plan and the contract automatically.

Handshake is an Atlassian Forge app for Jira, Jira Service Management, Confluence, Rovo, Teamwork Graph and the Atlassian MCP server, built for Codegeist 2026.

**[Watch the demo (4:32)](https://youtu.be/6m9M_PR7PsM)** | **[Install and test guide](JUDGES.md)** | **[Devpost story](submission/story.md)**

![Fair options on the Trade Board](https://ahammadshawki8.github.io/panaroma/files/f13b3e5c-b85b-46f7-8fbe-91f36959a9b3.gif)

## The problem

On a fixed-price project, every "small" client request is either done for free or turns into an awkward email thread about money. Agencies lose margin, clients feel nickel-and-dimed, and the Jira plan and the contract drift apart. [52% of projects](https://www.pmi.org/learning/library/scope-creep-rising-11308) experience scope creep, and [57% of agencies lose USD 1,000 to 5,000 a month](https://www.ignitionapp.com/news/2025-agency-pricing-cashflow-report) on unbilled work.

## How it works

1. **The client asks** for something new in the Jira Service Management portal.
2. **Handshake finds fair options.** On the **Trade Board** in Jira, the project manager enters an estimate. A deterministic solver reads the live plan and offers fair options: **pay** for it, **swap** it for optional work that has not started, **defer** it to phase 2, or a **mix**. It never trades work that has started or that something else depends on, and says why. Teamwork Graph shows who is affected by each option.
3. **The agency builds its offer.** It picks which options the client sees, changes any price (Handshake's figure stays as the guide), adds terms in its own words, or builds its own swap. The **Scope Broker** Rovo agent quotes the matching contract clause from Confluence, drafts terms and suggests counter-offers, using only numbers from Jira and the solver.
4. **Both sides negotiate.** The client sees plain options with the price difference only (no hours or rates). They approve one with a tap, or offer a different amount. The agency accepts, counters or declines on the Trade Board, live, for as many rounds as it takes. Every offer is a public comment on the request.
5. **The deal applies itself.** The agreement is recorded as a native JSM approval. Handshake adds and estimates the new task, moves swapped tasks to phase 2 with a comment, writes a change agreement under the contract in Confluence (with the negotiated price and terms), records it in the ledger and locks the agreed scope again. Both screens update by themselves (Forge Realtime).
6. **Stale approvals are refused.** If the plan changed while the client was deciding, the approval is refused and fresh options are offered.

Also: a per-task **scope panel** in Jira that flags unplanned work, a **deal ledger** (paid, traded, deferred, given as goodwill, and what was given up in negotiation), a **Scope health** dashboard gadget for managers, and the same tools for Claude Code and other MCP clients, with an open-source [agent skill](skills/handshake/SKILL.md).

## Architecture

![Architecture](https://ahammadshawki8.github.io/panaroma/files/dea3f1bb-b885-4537-97db-57199843245d.png)

Every price comes from Jira estimates and a deterministic solver; Rovo only explains. A SHA-256 hash of the plan is checked when options are sent, when the client taps and when the deal is applied, and the deal executor runs exactly once per approval.

## Try it

See [JUDGES.md](JUDGES.md): install, create the sample with one click, and run the whole journey, negotiation included, in about 20 minutes.

## Built with

| Atlassian capability | How Handshake uses it |
|---|---|
| Jira (`jira:projectPage`, `jira:issuePanel`, `jira:adminPage`, `jira:dashboardGadget`) | Trade Board, scope panel, setup, Scope health gadget; reads the plan, writes tasks, versions, links and comments |
| Jira Service Management (`jiraServiceManagement:portalRequestDetail`) | Client view in the portal; native approvals, public comments, customers |
| Confluence | Reads the contract, writes a change agreement page per deal |
| Rovo (`rovo:agent` + 4 `action`s) | Scope Broker agent with reusable actions |
| Atlassian MCP (`rovo:mcp`) | The same 4 tools for Claude Code, Cursor and other MCP clients |
| Teamwork Graph | "Who is affected" across projects for every option |
| Forge `trigger`, `consumer` (queue), KVS, Realtime | Deal executor that runs once per approval; storage; live updates on both screens |

Custom UI with React and Atlaskit design tokens, light and dark. No external services: the app is eligible for **Runs on Atlassian**.

## Repository

| Path | What it is |
|---|---|
| `manifest.yml` | Forge modules, scopes and permissions |
| `src/` | Backend: resolvers (`index.js`), Rovo actions, trigger, deal executor and the solver (`lib/`) |
| `static/web/` | One Custom UI app for every surface, routed by module |
| `prompts/` | The Scope Broker agent prompt |
| `skills/handshake/` | Open-source skill for third-party agents using the MCP tools |
| `test/`, `test-integration/` | Unit tests; an integration run against a dev site |
| `submission/` | Devpost story, posters (HTML sources and PNGs) and product GIFs |
| `JUDGES.md` | Install and test instructions |
| `Plan.md` | Design, plan and progress log |

## Development

```
npm install
cd static/web && npm install && npm run build && cd ../..
forge lint
forge deploy -e <environment>
forge install -e <environment> --site <site>.atlassian.net --product jira
npm test                    # 51 unit tests: solver, plan hash, client copy, negotiation, deal executor
npm run test:integration    # runs the real sample setup against a dev site, then deletes it
```

## Privacy

Handshake runs entirely on Atlassian's Forge platform. It sends no data to any service outside Atlassian, and the app is eligible for the Runs on Atlassian program.

**What it stores, in Forge storage on the site where it is installed:**
- Atlassian account IDs and display names of the client approver, the client requesters and the people who send or approve options, and the email addresses an admin types in Setup to add client people;
- project settings (fixed price, hourly rate, desk and contract page), locked scope snapshots (work item keys, summaries, estimates, status, dependencies), proposals, deals and the deal ledger.

**Why:** to show the right options to the right person, to check that only the client approver can approve, and to keep a record of what was agreed.

**What it creates in your products:** work items, comments, versions and links in Jira; a service desk, a request type and portal customers in Jira Service Management; pages in Confluence. These follow your site's own permissions and data policies.

**How long:** until you remove it. "Remove sample data" deletes the sample and its records; disconnecting a project in Setup deletes that project's Handshake records; uninstalling the app removes its storage as described in Atlassian's Forge documentation. Portal customers created for the sample stay in your site's user list, as Jira has no API to delete them; a site admin can remove them.

**Contact:** open an issue at https://github.com/ahammadshawki8/handshake/issues.

## Terms of use

Handshake is a Codegeist 2026 entry, provided as is, without warranty of any kind, under the MIT licence. Use it at your own risk; test it on a development or sandbox site first.

## Licence

MIT. See [LICENSE](LICENSE).

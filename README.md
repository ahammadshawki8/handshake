# Handshake

**Turn every scope change into a handshake.**

Agencies lose money doing unpaid extra work for clients. Handshake helps both sides agree on a fair trade in minutes, then updates the Jira plan and the contract automatically.

Handshake is an Atlassian Forge app for Jira, Jira Service Management, Confluence and Rovo, built for Codegeist 2026.

## How it works

1. A client asks for something new in the Jira Service Management portal.
2. On the **Trade Board** in Jira, the project manager enters an estimate. A deterministic solver reads the live plan and offers fair options: **pay** for it, **swap** it for optional work that has not started, **defer** it to phase 2, or a **mix**. It never trades work that has started or that something else depends on, and explains why.
3. The **Scope Broker** Rovo agent quotes the matching contract clause from Confluence and explains the options. Every number comes from Jira and the solver, never from the model.
4. The project manager builds the offer: picks which options the client sees, changes any price (Handshake's figure stays as the guide) and adds terms in their own words, with help from Scope Broker if they like.
5. The client approver sees plain options and the price difference (no hours or rates). They approve one with a tap, or offer a different amount. The agency accepts, counters or declines on the Trade Board, live, as many rounds as it takes. The agreement is recorded as a native JSM approval, and every offer is a public comment on the request.
6. Handshake applies the deal at the agreed price, and both screens update by themselves (Forge Realtime): the new task is added and estimated, swapped tasks move to phase 2 with a comment, a change agreement page is written under the contract in Confluence, the ledger records what was suggested and what was agreed, and the agreed scope is locked again.
7. If the plan changed while the client was deciding, the approval is refused and fresh options are offered.

Also: "who is affected" from Teamwork Graph on every option, a per-task scope panel that flags unplanned work, a deal ledger with goodwill exceptions, a **Scope health** dashboard gadget for managers, and the same actions as MCP tools for Claude Code and other clients.

## Try it

See [JUDGES.md](JUDGES.md): install, create the sample with one click, and run the whole journey in about 15 minutes.

## Built with

- **Forge** modules: `jira:projectPage` (Trade Board), `jira:issuePanel` (scope panel), `jira:adminPage` (setup), `jiraServiceManagement:portalRequestDetail` (client view), `jira:dashboardGadget` (scope health), `trigger` + `consumer` (deal executor), `rovo:agent` + 4 `action`s, `rovo:mcp`.
- **Forge Realtime** for live updates: global channels secured with signed tokens, published from resolvers, the trigger and the queue consumer.
- **Custom UI** with React and Atlaskit design tokens, light and dark.
- **Forge KVS** for baselines, proposals, deals and the ledger. No external services: the app is eligible for Runs on Atlassian.

## Development

```
npm install
cd static/web && npm install && npm run build && cd ../..
forge lint
forge deploy -e <environment>
forge install -e <environment> --site <site>.atlassian.net --product jira
npm test                    # unit tests: solver, plan hash, client copy, deal executor
npm run test:integration    # runs the real sample setup against a dev site, then deletes it
```

Project plan and status: [Plan.md](Plan.md).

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

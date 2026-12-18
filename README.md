# Handshake

**Turn every scope change into a handshake.**

Agencies lose money doing unpaid extra work for clients. Handshake helps both sides agree on a fair trade in minutes, then updates the Jira plan and the contract automatically.

Handshake is an Atlassian Forge app for Jira, Jira Service Management, Confluence and Rovo, built for Codegeist 2026.

## How it works

1. A client asks for something new in the Jira Service Management portal.
2. On the **Trade Board** in Jira, the project manager enters an estimate. A deterministic solver reads the live plan and offers fair options: **pay** for it, **swap** it for optional work that has not started, **defer** it to phase 2, or a **mix**. It never trades work that has started or that something else depends on, and explains why.
3. The **Scope Broker** Rovo agent quotes the matching contract clause from Confluence and explains the options. Every number comes from Jira and the solver, never from the model.
4. The client approver sees plain options and the price difference (no hours or rates) and approves one with a tap. It is recorded as a native JSM approval.
5. Handshake applies the deal: the new task is added and estimated, swapped tasks move to phase 2 with a comment, a change agreement page is written under the contract in Confluence, the ledger is updated and the agreed scope is locked again.
6. If the plan changed while the client was deciding, the approval is refused and fresh options are offered.

Also: "who is affected" from Teamwork Graph on every option, a per-task scope panel that flags unplanned work, a deal ledger with goodwill exceptions, and the same actions as MCP tools for Claude Code and other clients.

## Try it

See [JUDGES.md](JUDGES.md): install, create the sample with one click, and run the whole journey in about 15 minutes.

## Built with

- **Forge** modules: `jira:projectPage` (Trade Board), `jira:issuePanel` (scope panel), `jira:adminPage` (setup), `jiraServiceManagement:portalRequestDetail` (client view), `trigger` + `consumer` (deal executor), `rovo:agent` + 4 `action`s, `rovo:mcp`.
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

## Licence

MIT. See [LICENSE](LICENSE).

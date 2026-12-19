---
name: handshake
description: Use when a client on a fixed-price Jira project asks for extra work and you need fair options (pay, swap optional work, defer, or a mix), the reason a task cannot be traded, or to send the options to the client approver. Works with the Handshake MCP tools on an Atlassian site where the Handshake Forge app is installed.
---

# Handshake: fair scope trades for fixed-price projects

Handshake is a Forge app for Jira, Jira Service Management, Confluence and Rovo. Its tools read the live Jira plan and return options worked out by a deterministic solver. Every number comes from Jira estimates and the project's price and rate, never from you.

## Connect

1. A site admin enables the tools once: admin.atlassian.com > Apps > Sites > your site > Connected apps > Handshake > Details > Tools > **Enable tools**.
2. Add the server to your agent, for example in Claude Code:
   `claude mcp add --transport http handshake https://mcp.atlassian.com/forge/99f8fea9-aee2-4059-a13d-9694d828b2a7`
3. Sign in when the agent asks. The tools act with your Atlassian permissions.

## Tools

| Tool | Use it to | Inputs |
|---|---|---|
| `get-scope-baseline` | See the approved scope: tasks, estimates, status, dependencies, price | `projectKey` |
| `find-trades` | Get the fair options for a new request | `projectKey`, `requestSummary`, `estimateHours` |
| `explain-trade` | Learn why a task can or cannot be swapped out, with the dependency chain | `projectKey`, `issueKey` |
| `create-change-request` | Send the options to the client approver in the portal | `projectKey`, `requestSummary`, `estimateHours`, `requestKey` |

## How to work

1. **Ask for the estimate.** Never guess `estimateHours`. If the user has not given one, ask: "How many hours do you estimate for this?"
2. **Find the options** with `find-trades`. Present each option on one line: what happens and what the client pays. Keep the order the tool returns, and do not round, change or invent numbers.
3. **Explain refusals.** If the user wants to trade a task that is not offered, call `explain-trade` and quote its reasons (for example "Online checkout depends on Payment form").
4. **Send only on a clear yes.** Call `create-change-request` only after the user asks to send and names the client request (for example NWBCR-6). Without a `requestKey` the tool returns the open requests: ask which one.
5. **Report what was sent** from the tool's result: the client link and the option titles. Do not describe the client's view from memory.

## Rules

- The hourly rate and hours are internal. Never put them in text meant for the client; clients see plain options and the price difference only.
- Handshake refuses options when the plan changed after they were sent. If a tool says so, find fresh options rather than retrying.
- Prices can be negotiated in the Jira Trade Board and the client portal. The tools send Handshake's suggested prices; tell the user they can adjust prices, terms and which options to send on the Trade Board before or after sending.

## Example

> User: The client on NWB wants multilingual support, about 12 hours. What are our options?
>
> Agent: calls `find-trades` with `projectKey: NWB`, `requestSummary: Multilingual support`, `estimateHours: 12`, then lists: pay USD 360; swap Blog and Newsletter signup at no extra cost; swap Blog and pay USD 120; or plan it for phase 2.

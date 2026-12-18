# Handover to Shawki: Phase 3 (finalize, video, submit)

Hi Shawki, the build is done and the baton is yours. Everything about the product is in `Plan.md`; this file is the quick start.

**Deadline:** submitted by **22 Dec, 22:00 Bangladesh time** (hard deadline 23 Dec, 02:00).

---

## 1. What works (all verified on a live site)

- **F1 Setup**: "Use with my project" (the real product) and "Try with sample data" (one click), Reset the sample, Remove sample data.
- **F2 Locked scope** with a plan fingerprint (hash).
- **F3 Solver**: pay, swap, mix, defer; blocked swaps with the reason. On the sample, 12 h gives Pay USD 360, Swap Blog and Newsletter signup, Swap Blog and pay USD 120, Do it in Phase 2.
- **F4 Trade Board**: inbox, balance bar, option cards, try your own swap, send to client, QR code.
- **F5 Client view** in the portal: plain options, one-tap native JSM approval as the client.
- **F6 Stale check**: on panel load, on tap and in the executor.
- **F7 Deal executor**: task added, swapped tasks to Phase 2, Confluence annex, ledger, new locked scope, request resolved. Runs once per approval.
- **F8 Scope Broker** Rovo agent: quotes clause 4.2, never invents numbers.
- **F9 Teamwork Graph**: "Affects" on option cards.
- **F10 MCP**: verified from Claude Code.
- **F11 Ledger** with goodwill exceptions.
- **F13 Issue panel**: scope state, trade check, history, flags unplanned work.
- Cut: **F12** workflow validator (top of the cut list).
- Tests: 44 unit tests (`npm test`) and an integration run (`npm run test:integration`).

The last full golden-journey run (stale refusal included) passed on 19 Dec on Ashfaq's site.

## 2. Get running

```
git pull
npm install
cd static/web && npm install && npm run build && cd ../..
forge lint
```

Environments:
- `production`: what the install link installs. It has the finished app (deployed 19 Dec); redeploy with `forge deploy -e production` after any change you want judges to get.
- `development`: yours, installed on one-atlas-l9q7i but still on the Phase 1 scaffold. Deploy and upgrade to get the real app: `forge deploy -e development`, then `forge install --upgrade -e development --site one-atlas-l9q7i.atlassian.net --product jira`, then connect Confluence with `forge install -e development --site one-atlas-l9q7i.atlassian.net --product confluence`.
- `ashfaq`: Ashfaq's, on one-atlas-z4z7v. The sample is ready there (fresh request NWBCR-15).

Two things that cost us time:
- The manifest now declares **Jira required, Confluence optional**. On a site where the app was installed in Confluence separately, `forge deploy` refuses: run `forge uninstall -i <confluence installation id>` first, then deploy, then install Confluence again (it connects to the Jira installation).
- Scope changes need `forge deploy --approve MAJOR_VERSION_RULE` and then `forge install --upgrade` on every product.

## 3. Demo and video tips

- Before every take: **Handshake setup > Reset the sample**. It puts the plan back, clears the ledger and the annex pages, and creates a fresh request from Sam.
- In the sample the admin plays **Olivia**, the client approver. Sam is a portal-only customer you cannot log in as; that is fine, the requester never needs to act.
- Stale approval demo: send the options, move **Blog** to In Progress in Jira, then tap Approve in the client view. Move Blog back afterwards.
- Scope Broker: show the conversation from a **new chat** (an early version described the sent options in its own words; fixed on 19 Dec).
- The deal applies in about 20 seconds; the Trade Board updates every 5 seconds.
- Teamwork Graph avatars sometimes say "via Jira": the graph preview API answers only part of the time. Reload, or show it again later.

## 4. Known issues and limits

- Teamwork Graph: only `BLOCKS` works in `jiraWorkItemHierarchy`, and even that fails on about 3 calls in 4. Handshake retries 8 times, caches the last answer 15 minutes, and falls back to Jira.
- Apps cannot add a request type to a portal group: a real desk needs one manual drag of "Ask for a change" into a portal group (Setup says so). The sample does not need it.
- Jira never lets a reporter approve their own request: the requester and the approver are different people by design.
- Live updates use 5 second polling, not Forge Realtime (the plan's fallback).
- JUDGES.md has a placeholder for the install link.

## 5. Still open from Phase 2 (owner in brackets)

- [x] **Production deploy** of the finished app (19 Dec, version 2.0.0, Runs on Atlassian eligible).
- [ ] **Distribution**: developer console > Handshake > Distribution > enable sharing, copy the install link into JUDGES.md (Ashfaq or Shawki).
- [ ] **Clean-site run** of JUDGES.md from the install link (a site with no Handshake on it; Shawki's one-atlas-l9q7i works once its development install is removed, or a new free developer site).
- [ ] **Raw walkthrough recording** of the golden journey for the video (Ashfaq).
- [ ] **Install swap** in community thread 103885 (Ashfaq or Shawki).

Then Phase 3 in `Plan.md` section 11.

## Quick facts

- **App ID:** `99f8fea9-aee2-4059-a13d-9694d828b2a7`
- **MCP endpoint:** `https://mcp.atlassian.com/forge/99f8fea9-aee2-4059-a13d-9694d828b2a7`
- **Ashfaq's site:** https://one-atlas-z4z7v.atlassian.net (environment `ashfaq`)
- **Shawki's site:** https://one-atlas-l9q7i.atlassian.net (environment `development`)
- **Repo:** https://github.com/ahammadshawki8/handshake
- **Privacy policy and terms (distribution form):** https://gist.github.com/ashfaqstu/3e112d3ebb7a21256e9f89f73c81485b (public gist, because the repo is private; Atlassian requires a URL that answers 200 to node-fetch). Same text as the README Privacy and Terms sections; keep them in step.

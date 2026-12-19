# Handover to Shawki: Phase 3 (finalize, video, submit)

Hi Shawki, the build is done and the baton is yours. Everything about the product is in `Plan.md`; this file is the quick start.

**Deadline:** submitted by **22 Dec, 22:00 Bangladesh time** (hard deadline 23 Dec, 02:00).

---

## 0. Your human review (start here, about 30 minutes)

Everything below runs on your dev site, one-atlas-l9q7i, which has the redesign and the negotiation (version 3.6). The sample is reset and Sam's fresh request is NWBCR-9. Judges get the same app once it is deployed to production after your review.

Write anything you want changed in the **Notes** line under each step (or just tell Claude in chat), then say "review done".

**A. Setup**

Where: click the **gear** at the top right of Jira, then **Marketplace apps** (under "Jira admin settings"). In the left menu, under **Apps**, click **Handshake setup**. On your dev site it carries a grey DEV tag; judges on production will not see that tag.

![Gear menu: Marketplace apps](docs/img/nav-1-gear-menu.png)

![Left menu: Apps > Handshake setup](docs/img/nav-2-handshake-setup-menu.png)

- [ ] The page opens straight on the ready sample: green "The sample is ready" box, **Open the Trade Board** (black) and **Reset the sample**.
- [ ] The brand mark (two linked diamonds, one orange) sits left of "Setup"; the chosen card has an orange outline.
- Notes:

**B. Trade Board**

Where: the black **Open the Trade Board** button on the setup page. Or open the project **[Sample] Northwind Bakery website**; in the tab row under the project name, click **More**, then **Handshake** (last item).

![Setup page: Open the Trade Board](docs/img/nav-3-setup-ready.png)

![Project tabs: More > Handshake](docs/img/nav-4-project-more-handshake.png)

- [ ] Header: HANDSHAKE eyebrow, green **Live** badge, "Trade Board", Requests and Ledger tabs.
- [ ] The five-step track sits under the request; step 1 is orange.
- [ ] Type `12`, **Find fair options**: the balance bar tips, the four cards slide in one after another, the track moves to step 2.
- [ ] Click a card: orange outline, it lifts, the bar levels ("Balanced"). Click **Payment form** under Try your own swap: red "not possible" box.
- [ ] **Ask Scope Broker**: Rovo opens; with the panel open, the board stacks into one column with no overlap.
- [ ] The balance bar's right pan is one box with a thin green and orange strip along its floor (no more overlapping boxes), and a "Released / Paid" legend when both apply.
- [ ] **3 Build your offer**: every option ticked at its suggested price. Untick one and it fades on its card too. Change a price and the title follows, with "Back to USD ...". **+ Add terms** opens a box and "Draft terms with Scope Broker".
- [ ] **Send 4 options** (the button counts what is ticked): orange "Waiting for ..." box with the QR code; the track is on step 4, "Negotiate".
- Notes:

**B2. Negotiation (do this on a second run: Setup > Reset the sample first, or after C)**
- [ ] Send with the pay option at `400` and a terms line. In the client view: choose it, **Offer a different amount**, set `250`, send. The form scrolls into view and the offer is described as binding.
- [ ] The Trade Board shows the **Offer from ...** card within seconds (no reload): the client's amount large, what you give, the gap bar, **Accept / Counter / Decline**. The inbox pill reads "Offer in: USD 250".
- [ ] **Counter**: dial, chips "Meet in the middle" and "Hold your price" (a "Your past deals here" chip appears once the ledger has negotiated deals), a line for the client, **Ask Scope Broker**, **Send counter**.
- [ ] Client view: "Your agency countered" card with **Accept**, **Offer again** (starts between the two numbers) and **Decline**. Accept it, or offer again and accept on the board.
- [ ] Afterwards: the Trade Board says "Agreed with ...: ... USD 330" and "Agreed at USD 330, Handshake suggested USD 360, after 2 offers"; the Confluence annex has **Negotiated** and **Terms** rows; the ledger row says "Negotiated from USD 360 in 2 offers" and the hero notes the amount given up.
- Notes:

**C. Client view (Open the client view, or scan the QR on your phone)**
- [ ] Brand mark, four plain options, no hours or rates; the selected option turns orange; the big black **Approve this option** button.
- [ ] After approving: the two diamonds slide together above "Agreed", then the green line "Multilingual support is in your plan..." appears by itself, no refresh.
- [ ] Meanwhile the Trade Board tab (leave it open) shows "Approved just now" within seconds, then **Agreed and applied** with the mark, and all five steps green.
- Notes:

**D. Ledger, issue panel, gadget**
- [ ] Ledger tab: USD 360 hero with an orange edge, four tiles, one row.
- [ ] Open NWB-8 Blog (search `NWB-8` in the top search bar). Scroll the left column below "Confluence content" to the **Handshake scope** panel: "Moved to phase 2" with the agreement link.

![Issue view: Handshake scope panel, below Confluence content](docs/img/nav-5-issue-panel.png)

- [ ] Left sidebar > **Dashboards** > **Handshake demo** (also under Starred): the Scope health gadget shows USD 360 and the sample project row with a Trade Board link.

![Dashboards list: Handshake demo](docs/img/nav-6-dashboards-list.png)

![The Scope health gadget (before the journey it shows USD 0 and "1 to size")](docs/img/nav-7-gadget.png)

- Notes:

**E. Out-of-date approval (optional, 3 minutes)**
- [ ] Setup > Reset the sample; on the board send options for the new request; move Blog to In Progress; open the client view: "These options are out of date", and the board shows the yellow "The plan changed" box with **Send fresh options**, by itself. Move Blog back to To Do and reset the sample.
- Notes:

**F. Overall**
- [ ] Copy, colours, spacing: anything that feels off, too busy or unclear for a first-time judge?
- Notes:

After your review, Claude applies your notes, deploys to production, fills in the install link, runs the clean-site check and updates the video tips.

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
- **Live updates** (Forge Realtime): the Trade Board and the client view update by themselves.
- **Scope health gadget** (`jira:dashboardGadget`) for managers, on any Jira dashboard.
- **Redesign** to the brand kit (poster.png): brand mark, ink buttons, orange for Handshake and selection, a five-step journey track, motion that respects reduced-motion settings.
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
- `development`: yours, on one-atlas-l9q7i with the finished app (version 3, upgraded 19 Dec), Jira and Confluence connected. The sample is ready (fresh request NWBCR-3).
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
- Live updates use Forge Realtime (global channels with signed tokens). If Realtime is unavailable, the board falls back to 5 second polling, and a 20 second safety poll always runs while waiting on the client.
- The gadget thumbnail in the gadget picker loads from the GitHub repo, so it is blank until the repo is public.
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

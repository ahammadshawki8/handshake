# Handover to Ashfaq: Phase 2 (build)

Hi Ashfaq, the project is set up and it is your turn.

**Hand back by 21 Dec, 18:00 Bangladesh time.** Shawki needs about 28 hours after that for finishing, the video and the Devpost submission.

Everything about the product is in `Plan.md`. This file only covers getting set up and where to start.

---

## 1. Access (do first)

- [ ] Accept the GitHub invite to `ahammadshawki8/handshake`.
- [ ] Create your Atlassian account at https://id.atlassian.com/signup with **ashfaqulhasan9@gmail.com**, then tell Shawki. He adds you as **Admin** on the Forge app so you can deploy, install and read logs on your own.
- [ ] Create a Forge API token: https://id.atlassian.com/manage-profile/security/api-tokens

## 2. Machine setup

- [ ] Install Node **24.22 or newer**. Forge CLI 16.2 refuses older versions.
- [ ] Install and log in to the Forge CLI:
  ```
  npm install -g @forge/cli@latest
  forge login
  ```
- [ ] Once you are Admin on the app, get your own free Codegeist demo site (it comes with Rovo, JSM and Confluence):
  ```
  forge site provision
  ```
- [ ] Clone, build, deploy and install on your site:
  ```
  git clone https://github.com/ahammadshawki8/handshake
  cd handshake
  npm install
  cd static/web && npm install && npm run build && cd ../..
  forge lint
  forge deploy -e development --non-interactive
  forge install -e development --site <your-site>.atlassian.net --product jira --non-interactive
  ```
- [ ] Open your site, open any Jira project and check that the **Handshake** project page shows the placeholder screen.

If `forge whoami` says "not logged in" even after `forge login`, set the Windows **user** environment variables `FORGE_EMAIL` and `FORGE_API_TOKEN` instead.

## 3. What to build

Read `Plan.md` top to bottom first:

- Rules: section 0
- Your checklist: section 11, **Phase 2**
- Golden journey: section 7
- Design: section 8
- Architecture: section 9
- Solver spec: section 10

Work in this order:

1. **F1 to F7**: must work for the video:
   - sample data
   - baseline
   - solver
   - Trade Board
   - client portal view
   - stale-approval check
   - deal executor
2. **F8 and F9**: bonus prizes (Scope Broker Rovo agent, Teamwork Graph).
3. F13, F10, F11: only if time allows.

If you fall behind, use the cut list in section 11. **Never cut F1 to F8.**

## 4. Rules that matter most

- Commit only from your own GitHub account (`ashfaqstu`). Never add Claude or any AI as co-author: no `Co-Authored-By` lines.
- No emojis and no long dashes anywhere: code, UI, docs, commits.
- No generic, AI-looking UI. Follow the design direction in Plan.md section 8.
- Every number shown to the client comes from Jira estimates and the solver, never from AI.
- The client never sees internal rates or margins.
- Plan.md is the planning doc. Tick its checkboxes and add a progress-log line after each feature.

## 5. Prompt for your Claude Code

Paste this when you start a session:

> Read Plan.md and HANDOVER.md fully. You are building Phase 2 for me (GitHub: ashfaqstu). Follow the Rules in Plan.md section 0 strictly and never add yourself as a git co-author. Work through Plan.md section 11 Phase 2 in order, starting at F1, following sections 7 to 10. After each feature: run forge lint, build the UI, deploy to development, install or upgrade on my site, verify it works in the browser, tick the checkbox, add a progress-log line, then commit and push.

## 6. Before you hand back (Plan.md section 12)

- [ ] Set the app's distribution to sharing, install it from the install link on a second clean site, and run the golden journey end to end.
- [ ] Write `JUDGES.md`:
  - site requirements
  - exact steps
  - the numbers judges should see
  - how to remove the sample data
- [ ] Record a raw screen walkthrough of the golden journey (no editing needed) and share the file with Shawki.
- [ ] Push everything and add a progress-log entry in Plan.md with:
  - what works
  - known bugs
  - the deploy state
  - the install link
- [ ] Tell Shawki the baton is back.

## Quick facts

- **App ID:** `99f8fea9-aee2-4059-a13d-9694d828b2a7`
- **Developer Space:** DoNotMiss (owner: Shawki)
- **Shawki's dev site:** https://one-atlas-l9q7i.atlassian.net
- **Repo:** https://github.com/ahammadshawki8/handshake
- **Deadline:** 22 Dec, 12:00 PT, which is **23 Dec, 02:00 Bangladesh time**

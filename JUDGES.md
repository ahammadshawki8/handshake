# Handshake: install and test guide for judges

Handshake helps an agency and its client agree on a fair trade when the client asks for more work on a fixed-price project. The agency sees fair options in Jira, the client approves one in the Jira Service Management portal, and Handshake then updates the Jira plan and writes the change agreement in Confluence.

This guide takes about 20 minutes. Every step works on a fresh site with sample data that Handshake creates and removes for you.

---

## 1. What you need

- An Atlassian Cloud site with **Jira**, **Jira Service Management** and **Rovo**. **Confluence** is optional but recommended: without it the contract and the change agreement pages are skipped. A free Codegeist developer site has all of them.
- You must be a **site administrator** (and an organization administrator for the optional MCP step).
- A phone is nice for the client step but not required.

## 2. Install

1. Open the **[install link](https://developer.atlassian.com/console/install/99f8fea9-aee2-4059-a13d-9694d828b2a7?signature=AYABePzisKvApRqHUSOm5BYriYcAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBm9WTDyAQsO%2FlRzG0kQQR8wAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDL8z6TqGlSYvlGIqAQIBEIA7DShhYZ5LE7jxGnVhZ7FJS1dnl4GORH2oLwxdpdtFJlx7BXC8hfZxUCnW3UtKa6nQeWTauqAlNaTEdysAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEaTdBlpMEYSxn6J3wouk5FAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMuyKU%2FvfPIXIopsYmAgEQgDu2qsHUdDjx5BO2GpSXzQDmwXL4GF2Z7iA1tWjhCeTbMpi2BNJBn4lbUwdDvde2QjbANq8yddZ6iP%2F3jwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAYg5kBnmDV7NmZHljWR9NuMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwG8lRItYhQeP%2BA55sCARCAO7BLO7X2R9uH85fVcujMeOK6cf%2B9Q49BTFOVi62xhUUj5GbCn8pJj%2FpIRfDoIpb40SV5nlXw2zBKHCxJAgAAAAAMAAAQAAAAAAAAAAAAAAAAABMJu02%2Fde4%2FgnqDELaUkJv%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLXjIW6iOcyL3TK03HQy7u%2FXUlp%2BN7y4LhuEsEKc9RDHLJhFEY%2FMI6%2B48NfkCbzcLISrjC2H2KKMsbGrwjcQmrDdx8%3D&product=jira&product=confluence)** (it installs Handshake in Jira and connects it to Confluence).
2. Click **Get app**, pick your site, **tick Confluence** under "additional Atlassian apps", and click **Install**. Handshake installs in Jira and connects to Confluence (about a minute).
3. Check that the site has **Rovo**: an **Ask Rovo** button shows at the top of Jira. The Codegeist developer sites include it. A plain free site does not, and adding it there means starting a trial in admin.atlassian.com (Atlassian apps > Add app). Only the Scope Broker step needs Rovo; everything else works without it, and Handshake tells you if it is missing.
4. Optional but recommended for the "who is affected" avatars: in **admin.atlassian.com > Apps > Sites > your site > Connected apps > Handshake**, check that the Teamwork Graph permissions are allowed.

Handshake acts as the app for setup, so there is no "Allow access" prompt. Setup still checks that you are a Jira administrator.

## 3. Create the sample (1 minute)

1. Click the **gear** at the top right of Jira, then **Marketplace apps** (under "Jira admin settings"). In the left menu, under **Apps**, click **Handshake setup**.

   ![Gear menu: Marketplace apps](docs/img/nav-1-gear-menu.png)

   ![Left menu: Apps > Handshake setup](docs/img/nav-2-handshake-setup-menu.png)

2. Click **Try with sample data**, then **Create sample data**. Eleven steps tick off one by one, then **The sample is ready** appears with an **Open the Trade Board** button.
3. You get:
   - **[Sample] Northwind Bakery website** (key `NWB`): a USD 3,000 fixed-price website, 13 estimated tasks, 100 hours in total. Blog, Newsletter signup, Instagram feed, Store locator and Payment form are optional. Online checkout depends on Payment form.
   - **[Sample] Northwind client requests** (key `NWBCR`): a service desk with one request type, "Ask for a change".
   - A Confluence space **[Sample] Northwind Bakery** with the contract. Clause 4.2 says multilingual work is not included.
   - **Sam Ortiz (Sample)** has asked: "Can we add multilingual support?" (`NWBCR-1`).
   - **You play Olivia**, the client approver. (Jira never lets the person who raised a request approve it, so the sample uses two client people: Sam asks, you approve.)

If your site already uses these keys, Handshake picks the next free ones (for example `NWB2`).

## 4. The golden journey

### Step 1: the agency sees fair options (Trade Board)
1. Click **Open the Trade Board** in setup (or open the project **[Sample] Northwind Bakery website**; click the **Handshake** tab in the row under the project name; if the row is full it sits under **More**). The **Trade Board** opens on Sam's request. A track at the top shows the five steps of the journey, and a green **Live** badge shows live updates are on.

   ![Setup page: Open the Trade Board](docs/img/nav-3-setup-ready.png)

   ![Project tabs: More > Handshake](docs/img/nav-4-project-more-handshake.png)

2. In **Your estimate (hours)** type `12`, then click **Find fair options**.
3. Expect exactly these four options, worked out from the live Jira plan (no AI):

| Option | Client pays |
|---|---|
| Pay USD 360 | USD 360 |
| Swap Blog and Newsletter signup | USD 0 |
| Swap Blog and pay USD 120 | USD 120 |
| Do it in Phase 2 | USD 0 |

4. Click the option cards. The **balance bar** tips under the 12 unpaid hours and levels out for each option.
5. Each card shows **Affects**: the people whose work moves, and from Teamwork Graph, people whose work depends on it. (The Teamwork Graph API is in preview and sometimes does not answer; the card then says "via Jira" and shows the Jira assignees.)
6. Under **Try your own swap**, click **Payment form**. Expect a red box: "Online checkout depends on Payment form."

### Step 2: ask the Scope Broker agent (Rovo)
1. Click **Ask Scope Broker**. Rovo chat opens with the request.
2. Expect it to restate the request and quote clause 4.2 of the contract word for word, then ask for your estimate.
3. Reply `12 hours`. Expect the same four options. Every number comes from Handshake's actions, never from the model.

### Step 3: build your offer and send it
1. Back on the Trade Board, scroll to **3 Build your offer**. Every fair option is ticked, at Handshake's suggested price. You could untick an option, change a price or add terms in your own words; for this run, leave them as they are.
2. Click **Send 4 options**.
3. A QR code appears. Scan it with your phone, or click **Open the client view**.

### Step 4: the client approves (customer portal)
1. On the request in the portal you see **Choose how to add Multilingual support**, with four options in plain words and the price difference only: no hours, no rates.
2. Choose **Swap it for Blog and Newsletter signup** and tap **Approve this option**.
3. Expect the **Agreed** screen with the Handshake mark. The approval is recorded as a native Jira Service Management approval in your name.

### Step 5: the deal applies itself
Keep the Trade Board open in another tab. Within a few seconds of the tap it shows **Approved just now**, with no reload (Forge Realtime). Within about 20 seconds it shows **Agreed and applied**, and the client view updates by itself too:
- a new task **Multilingual support, 12 h** in the sample project (Phase 1), linked to the request;
- **Blog** and **Newsletter signup** moved to the **Phase 2** version, each with a comment saying why;
- a Confluence page **Change agreement NWBCR-1: Multilingual support** under the contract;
- Phase 1 still adds up to **100 hours, still USD 3,000**.

Also look at:
- the **Ledger** tab on the Trade Board: USD 360 of extra work covered, 12 hours traded, price still USD 3,000;
- any task's **Handshake scope** panel (for example Blog, `NWB-8`: "Moved to phase 2", with the agreement and a link to the annex). If you do not see it in the left column of the work item, click the **apps** button next to the title and choose **Handshake scope** once.

  ![Work item: apps button > Handshake scope](docs/img/nav-9-issue-apps-button.png)


  ![Issue view: Handshake scope panel](docs/img/nav-5-issue-panel.png)

### Step 6: negotiate a price (about 3 minutes)
Real deals are rarely one round. Handshake lets both sides bargain on the price, and the agreed figure flows into Jira, the contract and the ledger.
1. In **Handshake setup**, click **Reset the sample**. On the Trade Board open the new request, estimate `12`, **Find fair options**.
2. In **3 Build your offer**, change the price of **Pay USD 360** to `400` (the title follows, and "Back to USD 360" appears). Click **+ Add terms** and type, for example, "Half on approval, half at launch". Click **Send 4 options**.
3. In the client view, choose **Add it for USD 400** (the terms show under it), then **Offer a different amount**. Set `250` with the dial, add a line if you like, and tap **Send offer of USD 250**.
4. On the Trade Board, within seconds and with no reload, an **Offer from ...** card appears, and the request in the inbox shows an orange **Offer in: USD 250** pill. Click **Counter**, pick **Meet in the middle** (USD 330), and **Send counter of USD 330**.
5. In the client view, a **Your agency countered** card appears. Tap **Accept USD 330**.
6. Expect: **Agreed** at USD 330 on both screens, the Trade Board line "Agreed at USD 330, Handshake suggested USD 360, after 2 offers", a change agreement in Confluence with a **Negotiated** row and the **Terms** row, every offer as a public comment on the request, and a ledger row "Negotiated from USD 360 in 2 offers". The USD 30 given up is not counted as covered work.

You can also accept the client's offer from the Trade Board: the offer is binding, so Handshake records the native approval in the client's name and applies the deal.

### Step 7: a stale approval is refused
1. In **Handshake setup**, click **Reset the sample**. It puts the plan back and creates a fresh request from Sam.
2. On the Trade Board: open the new request, estimate `12`, **Find fair options**, **Send 4 options**.
3. In Jira, move **Blog** to **In Progress** (a developer started it).
4. In the client view, choose **Swap it for Blog and Newsletter signup** and tap **Approve**.
5. Expect: **These options are out of date**. Nothing is approved. The Trade Board says "The plan changed: Blog moved to In Progress" and offers **Send fresh options** (without the Blog).
6. Move Blog back to **To Do** when you are done.

## 5. Optional: scope health on a Jira dashboard

1. In the left sidebar click **Dashboards**, then **View all dashboards**, then **Create dashboard** (blue, top right). Give it any name and click **Save**. The **Add a Gadget** panel opens by itself (if not, click **Add gadget**).
2. In the **Add a Gadget** panel on the right, search for **Handshake** and click **Add** under **Handshake scope health**, then click **Done**.

   ![Add a Gadget: search Handshake](docs/img/nav-8-add-gadget.png)

3. Expect one headline figure (extra client work paid for or traded, USD 360 after the golden journey), and one row per connected project showing what needs sizing or is waiting on the client, with a link to its Trade Board.

   ![The Scope health gadget](docs/img/nav-7-gadget.png)

## 6. Optional: Handshake tools in Claude Code (MCP)

1. In **admin.atlassian.com > Apps > Sites > your site > Connected apps > Handshake > Details**, scroll to **Tools** and click **Enable tools** ("Expose tools to MCP-compatible apps"). External MCP access is off by default.
2. In a terminal: `claude mcp add --transport http handshake https://mcp.atlassian.com/forge/99f8fea9-aee2-4059-a13d-9694d828b2a7`
3. Start Claude Code, run `/mcp`, choose **handshake** and sign in. Your site appears once the tools are enabled.
4. Ask: "Using Handshake, the client on project NWB wants multilingual support, about 12 hours. Which contract clause covers it and what are the fair trades?"
5. For other agents, the open-source skill [skills/handshake/SKILL.md](skills/handshake/SKILL.md) teaches them how to use these tools safely (ask for the estimate, never invent numbers, send only on a clear yes).

## 7. Optional: use it on your own project

In **Handshake setup**, choose **Use with my project** and follow the seven steps: pick a project, enter the fixed price and hourly rate, tick the optional tasks, create the client desk, add the client approver (or yourself) and a requester, link the contract page, and lock the scope. The demo projects on a developer site work.

## 8. Clean up

- **Reset the sample** puts the sample back to the start (for another run).
- **Remove sample data** sends the sample projects and the contract space to the trash. Sam stays as a portal customer: Jira has no API to delete customers.

## Known limits

- Apps cannot put request types on the portal menu. For clients to raise requests themselves on a real desk, an admin drags "Ask for a change" into a portal group once. The sample raises Sam's request for him, so it does not need this.
- The Teamwork Graph API is in preview and answers only part of the time; Handshake retries, caches the last answer and falls back to Jira assignees.
- Rovo can take a few minutes to show a newly installed agent.

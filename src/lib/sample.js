import { jira, confluence, route } from './http';
import { getSample, saveSample, deleteSample, getConfig, deleteConfig, deleteBaselines, clearLedger } from './store';
import { connectProject, createDesk, ensureRequestType, setClientPeople, ensureCustomer, linkContract, freeProjectKey, REQUEST_TYPE_NAME } from './onboarding';
import { lockBaseline } from './scope';
import { resolveRequest } from './deals';
import { OPTIONAL_LABEL } from './scope-model';
import { SCRUM_TEMPLATE, SAMPLE, TASKS, LINKS, STEPS } from './sample-data';

// Sample data (Plan.md F1). It only creates the inputs a real agency already has (a project with
// estimated tasks, links and a contract), then runs the same onboarding steps as "Use with my project".

const nowIso = () => new Date().toISOString();

async function state() {
  return (await getSample()) || { steps: {}, issues: {} };
}

async function mark(s, step, patch = {}) {
  const next = { ...s, ...patch, steps: { ...s.steps, [step]: nowIso() } };
  await saveSample(next);
  return next;
}

const adf = (text) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

// Give the sample tasks real owners, so "who is affected" has people to show (F9). Uses people who can be assigned
// in the project, skipping bots and the admin; with nobody else on the site, everything goes to the admin.
async function assignPeople(s, adminId) {
  const users = await jira.app(route`/rest/api/3/user/assignable/search?project=${s.projectKey}&maxResults=50`);
  const humans = (users || []).filter((u) => u.accountType === 'atlassian' && u.active && u.accountId !== adminId && !/bot|bitbucket/i.test(u.displayName));
  const pick = (i) => humans[i]?.accountId || adminId;
  const byRole = { lead: adminId, design: pick(0), dev: pick(1), content: pick(2) };
  for (const t of TASKS) {
    const want = byRole[t.role] || adminId;
    if (!want) continue;
    await jira.app(route`/rest/api/3/issue/${s.issues[t.id]}/assignee`, { method: 'PUT', body: { accountId: want } });
  }
  return byRole;
}

const STEP_RUNNERS = {
  async project(s, { accountId }) {
    const key = await freeProjectKey(SAMPLE.projectKeyStem);
    const p = await jira.app(route`/rest/api/3/project`, {
      method: 'POST',
      body: { key, name: SAMPLE.projectName, projectTypeKey: 'software', projectTemplateKey: SCRUM_TEMPLATE, leadAccountId: accountId, assigneeType: 'UNASSIGNED' },
    });
    return { projectKey: key, projectId: String(p.id) };
  },

  async tasks(s) {
    const versions = {};
    for (const name of ['Phase 1', 'Phase 2']) {
      const v = await jira.app(route`/rest/api/3/version`, {
        method: 'POST',
        body: { name, projectId: Number(s.projectId), description: name === 'Phase 1' ? 'Agreed fixed-price scope' : 'Later work, priced separately' },
      });
      versions[name] = v.id;
    }
    const meta = await jira.app(route`/rest/api/3/issue/createmeta/${s.projectKey}/issuetypes`);
    const taskType = (meta.issueTypes || meta.values || []).find((t) => t.name === 'Task');
    const res = await jira.app(route`/rest/api/3/issue/bulk`, {
      method: 'POST',
      body: {
        issueUpdates: TASKS.map((t) => ({
          fields: {
            project: { key: s.projectKey },
            issuetype: { id: taskType.id },
            summary: t.summary,
            priority: { name: t.priority },
            labels: t.optional ? [OPTIONAL_LABEL] : [],
            timetracking: { originalEstimate: `${t.h}h` },
            fixVersions: [{ id: versions['Phase 1'] }],
          },
        })),
      },
    });
    if (res.errors?.length) throw new Error(`Some sample tasks could not be created: ${JSON.stringify(res.errors).slice(0, 300)}`);
    const issues = {};
    TASKS.forEach((t, i) => {
      issues[t.id] = res.issues[i].key;
    });
    return { issues, versions };
  },

  async links(s, { accountId }) {
    for (const [blocker, blocked] of LINKS) {
      // Verified on the dev site after the first run: see the dependency check in the progress log.
      await jira.app(route`/rest/api/3/issueLink`, {
        method: 'POST',
        body: { type: { name: 'Blocks' }, inwardIssue: { key: s.issues[blocker] }, outwardIssue: { key: s.issues[blocked] } },
      });
    }
    for (const t of TASKS.filter((x) => x.status)) {
      const key = s.issues[t.id];
      const { transitions } = await jira.app(route`/rest/api/3/issue/${key}/transitions`);
      const target = transitions.find((tr) => tr.to?.statusCategory?.key === t.status);
      if (target) await jira.app(route`/rest/api/3/issue/${key}/transitions`, { method: 'POST', body: { transition: { id: target.id } } });
    }
    return { owners: await assignPeople(s, accountId) };
  },

  async contract(s) {
    const probe = await confluence.appRaw(route`/wiki/api/v2/spaces?limit=1`, { allow: [401, 403, 404] });
    if (probe.status >= 400) return { contractSkipped: 'Confluence is not available on this site, so the contract step was skipped.' };
    let { spaceKey, spaceId } = s;
    if (!spaceId) {
      for (let i = 1; i < 20 && !spaceKey; i += 1) {
        const candidate = i === 1 ? SAMPLE.spaceKeyStem : `${SAMPLE.spaceKeyStem}${i}`;
        const found = await confluence.app(route`/wiki/api/v2/spaces?keys=${candidate}`);
        if (!(found.results || []).length) spaceKey = candidate;
      }
      const space = await confluence.app(route`/wiki/api/v2/spaces`, {
        method: 'POST',
        body: { name: SAMPLE.spaceName, key: spaceKey, description: { value: 'Sample contract space created by Handshake.', representation: 'plain' }, createPrivateSpace: false },
      });
      spaceId = String(space.id);
      spaceKey = space.key || spaceKey;
    }
    const page = await confluence.app(route`/wiki/api/v2/pages`, {
      method: 'POST',
      body: { spaceId, status: 'current', title: 'Northwind Bakery website: statement of work', body: { representation: 'storage', value: contractBody() } },
    });
    return { spaceKey, spaceId, pageId: String(page.id) };
  },

  async connect(s) {
    await connectProject({ projectKey: s.projectKey, price: SAMPLE.price, rate: SAMPLE.rate, sample: true });
    return {};
  },

  async desk(s, { accountId }) {
    const c = await createDesk({ projectKey: s.projectKey, leadAccountId: accountId, name: SAMPLE.deskName, keyStem: SAMPLE.deskKeyStem });
    return { deskKey: c.desk.projectKey, deskId: c.desk.id };
  },

  async requestType(s) {
    await ensureRequestType({ projectKey: s.projectKey });
    return {};
  },

  async people(s, { accountId }) {
    const c = await setClientPeople({ projectKey: s.projectKey, approver: { mode: 'me' }, requesters: [SAMPLE.requester], currentAccountId: accountId });
    return { requesterId: c.requesters[0].accountId };
  },

  async linkContract(s) {
    if (s.pageId) await linkContract({ projectKey: s.projectKey, pageId: s.pageId });
    return {};
  },

  async lock(s, { accountId }) {
    const config = await getConfig(s.projectKey);
    await lockBaseline(config, { lockedBy: accountId });
    return {};
  },

  async request(s) {
    const config = await getConfig(s.projectKey);
    const requester = s.requesterId || (await ensureCustomer({ deskId: config.desk.id, email: SAMPLE.requester.email, displayName: SAMPLE.requester.name })).accountId;
    const r = await jira.app(route`/rest/servicedeskapi/request`, {
      method: 'POST',
      body: {
        serviceDeskId: config.desk.id,
        requestTypeId: config.desk.requestTypeId,
        raiseOnBehalfOf: requester,
        requestFieldValues: { summary: SAMPLE.request.summary },
      },
    });
    // A request type made through the API only has a summary on its form, so the detail goes on the work item.
    await jira.app(route`/rest/api/3/issue/${r.issueKey}`, { method: 'PUT', body: { fields: { description: adf(SAMPLE.request.description) } } });
    return { requestKey: r.issueKey };
  },
};

// Run one step. Steps are idempotent: a finished step is skipped, so a failed run can simply be resumed.
export async function runSampleStep(stepId, ctx) {
  const runner = STEP_RUNNERS[stepId];
  if (!runner) throw new Error(`Unknown sample step ${stepId}.`);
  const s = await state();
  if (s.steps[stepId]) return { step: stepId, skipped: true, state: s };
  const patch = await runner(s, ctx);
  const next = await mark(s, stepId, patch);
  return { step: stepId, state: next };
}

export async function sampleStatus() {
  const s = await getSample();
  return { steps: STEPS, state: s || null, done: Boolean(s && STEPS.every((st) => s.steps[st.id])) };
}

// Reset the sample for another run of the journey (video takes, judges): remove work items added by deals, put every
// task back in Phase 1 with its original status, delete change agreements in Confluence, re-lock the scope and
// raise a fresh request from Sam. Old requests stay in the desk as history.
export async function resetSample({ accountId }) {
  const s = await getSample();
  if (!s?.steps?.request) throw new Error('Create the sample first.');
  const config = await getConfig(s.projectKey);
  const done = [];

  // Everything that is not one of the original sample tasks goes: work added by deals and anything made during a demo.
  const original = new Set(Object.values(s.issues));
  const all = await jira.app(route`/rest/api/3/search/jql`, {
    method: 'POST',
    body: { jql: `project = "${s.projectKey}"`, fields: ['summary'], maxResults: 100 },
  });
  for (const i of (all.issues || []).filter((x) => !original.has(x.key))) {
    await jira.app(route`/rest/api/3/issue/${i.key}`, { method: 'DELETE' });
    done.push(`removed ${i.key} ${i.fields.summary}`);
  }

  const versions = await jira.app(route`/rest/api/3/project/${s.projectKey}/versions`);
  const phase1 = versions.find((v) => v.name === 'Phase 1');
  for (const t of TASKS) {
    const key = s.issues[t.id];
    const issue = await jira.app(route`/rest/api/3/issue/${key}?fields=fixVersions,status,priority`);
    if (phase1 && (issue.fields.fixVersions || []).map((v) => v.id).join() !== phase1.id) {
      await jira.app(route`/rest/api/3/issue/${key}`, { method: 'PUT', body: { fields: { fixVersions: [{ id: phase1.id }] } } });
      done.push(`${key} back to Phase 1`);
    }
    if (issue.fields.priority?.name !== t.priority) {
      await jira.app(route`/rest/api/3/issue/${key}`, { method: 'PUT', body: { fields: { priority: { name: t.priority } } } });
    }
    const want = t.status || 'new';
    if (issue.fields.status?.statusCategory?.key !== want) {
      const { transitions } = await jira.app(route`/rest/api/3/issue/${key}/transitions`);
      const target = transitions.find((tr) => tr.to?.statusCategory?.key === want);
      if (target) {
        await jira.app(route`/rest/api/3/issue/${key}/transitions`, { method: 'POST', body: { transition: { id: target.id } } });
        done.push(`${key} back to ${target.to.name}`);
      }
    }
  }

  if (s.pageId) {
    const children = await confluence.appRaw(route`/wiki/api/v2/pages/${s.pageId}/children?limit=50`, { allow: [404] });
    for (const c of children.data?.results || []) {
      await confluence.appRaw(route`/wiki/api/v2/pages/${c.id}`, { method: 'DELETE', allow: [404] });
      done.push(`deleted page ${c.title}`);
    }
  }

  // Close earlier sample requests so the inbox and Scope Broker only show the fresh one.
  const open = await jira.app(route`/rest/api/3/search/jql`, {
    method: 'POST',
    body: { jql: `project = "${config.desk.projectKey}" AND statusCategory != Done`, fields: ['summary'], maxResults: 50 },
  });
  for (const r of open.issues || []) {
    const to = await resolveRequest(r.key).catch(() => null);
    if (to) done.push(`${r.key} closed (${to})`);
  }

  await assignPeople(s, accountId);
  done.push('owners assigned');
  await clearLedger(s.projectKey);
  done.push('sample ledger cleared');

  await lockBaseline(config, { lockedBy: accountId });
  const fresh = await STEP_RUNNERS.request(s);
  await saveSample({ ...s, requestKey: fresh.requestKey, resets: (s.resets || 0) + 1 });
  done.push(`new request ${fresh.requestKey}`);
  return { done, requestKey: fresh.requestKey };
}

// Remove everything the sample created. Projects go to the Jira trash (restorable for 60 days),
// the Confluence space to the Confluence trash. Sam stays as a portal customer: Jira has no API to delete customers.
export async function removeSample() {
  const s = await getSample();
  if (!s) return { removed: [] };
  const removed = [];
  for (const key of [s.deskKey, s.projectKey].filter(Boolean)) {
    const { status } = await jira.appRaw(route`/rest/api/3/project/${key}`, { method: 'DELETE', allow: [404] });
    if (status !== 404) removed.push(`Jira project ${key}`);
  }
  if (s.spaceId) {
    // v1 lookups are gone, but the v1 delete still works (v2 delete answers 400 on our test site).
    const { status } = await confluence.appRaw(route`/wiki/rest/api/space/${s.spaceKey}`, { method: 'DELETE', allow: [400, 401, 403, 404, 405, 410] });
    removed.push(status < 300 ? `Confluence space ${s.spaceKey}` : `Confluence space ${s.spaceKey} (delete it by hand: Confluence refused, ${status})`);
  }
  if (s.projectKey) {
    await deleteBaselines(s.projectKey);
    await deleteConfig(s.projectKey);
  }
  await deleteSample();
  return { removed };
}

function contractBody() {
  const row = (t) => `<tr><td>${t.summary}</td><td>${t.optional ? 'Optional' : 'Included'}</td></tr>`;
  return [
    '<p><em>Sample contract created by Handshake for the Northwind Bakery demo.</em></p>',
    '<h2>1. Parties</h2><p>Northwind Bakery (the client) and the agency.</p>',
    '<h2>2. Price</h2><p>A fixed price of USD 3,000 for the work in section 3. Extra work is billed at USD 30 per hour only when agreed in a change agreement.</p>',
    `<h2>3. Deliverables</h2><table><tbody><tr><th>Deliverable</th><th>Status</th></tr>${TASKS.map(row).join('')}</tbody></table>`,
    '<h2>4. Change control</h2>',
    '<p>4.1 Any change to the deliverables needs a written change agreement approved by the client approver.</p>',
    '<p>4.2 Multilingual content, translation and localisation are not included in this price. They can be added through a change agreement.</p>',
    '<p>4.3 Optional deliverables that have not started may be exchanged for new work of similar effort at no extra cost, or moved to phase 2.</p>',
    '<p>4.4 A change agreement becomes part of this contract as an annex.</p>',
    '<h2>5. Phases</h2><p>Phase 1 is the fixed-price scope above. Phase 2 work is planned and priced separately.</p>',
  ].join('');
}

export { REQUEST_TYPE_NAME };

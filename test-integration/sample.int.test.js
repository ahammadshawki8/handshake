// Runs the real sample setup against a dev site, checks what it built, then deletes it for good.
// Creates real projects: run only on a dev site. `npm run test:integration`
import api, { route } from '@forge/api';
import { SAMPLE, TASKS, STEPS } from '../src/lib/sample-data';
import { runSampleStep } from '../src/lib/sample';
import { readItems } from '../src/lib/scope';
import { getConfig, getCurrentBaseline, getSample } from '../src/lib/store';
import { planHash } from '../src/lib/scope-model';

jest.setTimeout(10 * 60 * 1000);

// Separate keys so a test run never collides with the real sample.
Object.assign(SAMPLE, {
  projectName: '[Test] Northwind Bakery website',
  projectKeyStem: 'HSTNWB',
  deskName: '[Test] Northwind client requests',
  deskKeyStem: 'HSTCR',
  spaceName: '[Test] Northwind Bakery',
  spaceKeyStem: 'HSTNW',
});

const j = async (p, init) => {
  const res = await api.asUser().requestJira(p, init);
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
};

let accountId;
let s;

beforeAll(async () => {
  accountId = (await j('/rest/api/3/myself')).data.accountId;
});

afterAll(async () => {
  if (process.env.HS_KEEP) return;
  const st = await getSample();
  for (const key of [st?.deskKey, st?.projectKey].filter(Boolean)) {
    const r = await api.asUser().requestJira(`/rest/api/3/project/${key}?enableUndo=false`, { method: 'DELETE' });
    console.log('cleanup project', key, r.status);
  }
  if (st?.spaceKey) {
    const r = await api.asUser().requestConfluence(`/wiki/rest/api/space/${st.spaceKey}`, { method: 'DELETE' });
    console.log('cleanup space', st.spaceKey, r.status);
  }
});

test('every sample step runs', async () => {
  for (const step of STEPS) {
    const t0 = Date.now();
    const res = await runSampleStep(step.id, { accountId });
    console.log(`step ${step.id} ${Date.now() - t0} ms`);
    s = res.state;
  }
  expect(STEPS.every((st) => s.steps[st.id])).toBe(true);
});

test('re-running a finished step does nothing', async () => {
  const res = await runSampleStep('tasks', { accountId });
  expect(res.skipped).toBe(true);
});

test('tasks, estimates, optional flags and the dependency chain read back as planned', async () => {
  const items = await readItems(s.projectKey);
  expect(items).toHaveLength(TASKS.length);
  const by = Object.fromEntries(items.map((i) => [i.summary, i]));
  expect(items.reduce((sum, i) => sum + i.estimateH, 0)).toBe(100);
  expect(by['Blog']).toMatchObject({ estimateH: 8, optional: true, statusCategory: 'new' });
  expect(by['Visual design'].statusCategory).toBe('done');
  expect(by['Home page'].statusCategory).toBe('indeterminate');
  // Checkout depends on Payment form; Launch depends on Checkout.
  expect(by['Online checkout'].dependsOn).toEqual([by['Payment form'].key]);
  expect(by['Launch and QA'].dependsOn).toEqual([by['Online checkout'].key]);
  expect(by['Payment form'].dependsOn).toEqual([]);
});

test('the baseline is locked with a hash that matches the live plan', async () => {
  const config = await getConfig(s.projectKey);
  const baseline = await getCurrentBaseline(s.projectKey);
  expect(baseline.version).toBe(1);
  expect(baseline.hash).toBe(planHash(await readItems(s.projectKey), config));
});

test('the desk keeps only "Ask for a change" (plus the email channel type, which Jira will not delete)', async () => {
  const config = await getConfig(s.projectKey);
  const types = (await j(`/rest/servicedeskapi/servicedesk/${config.desk.id}/requesttype`, { headers: { 'X-ExperimentalApi': 'opt-in' } })).data.values;
  expect(types.map((t) => t.name).filter((n) => n !== 'Emailed request')).toEqual(['Ask for a change']);
  expect(config.approvers[0].accountId).toBe(accountId);
});

test("Sam's request waits for approval, and setting the approver puts it in front of Olivia", async () => {
  const config = await getConfig(s.projectKey);
  const req = (await j(`/rest/servicedeskapi/request/${s.requestKey}`)).data;
  expect(req.reporter.accountId).toBe(s.requesterId);
  expect(req.currentStatus.status).toMatch(/approval/i);

  // What "Send to client" (F4/F5) will do: fill the Approvers field with the client approver.
  const fields = (await j('/rest/api/3/field')).data;
  const approversField = fields.find((f) => f.name === 'Approvers' && f.schema?.custom?.endsWith(':multiuserpicker'));
  await j(`/rest/api/3/issue/${s.requestKey}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { [approversField.id]: [{ accountId: config.approvers[0].accountId }] } }),
  });
  await new Promise((r) => setTimeout(r, 2000));
  const approvals = (await j(`/rest/servicedeskapi/request/${s.requestKey}/approval`)).data.values;
  expect(approvals[0].finalDecision).toBe('pending');
  expect(approvals[0].approvers.map((a) => a.approver.accountId)).toEqual([accountId]);
});

test('the contract page exists with clause 4.2', async () => {
  if (s.contractSkipped) return;
  const res = await api.asUser().requestConfluence(`/wiki/api/v2/pages/${s.pageId}?body-format=storage`);
  const page = await res.json();
  expect(page.body.storage.value).toContain('4.2 Multilingual content');
});

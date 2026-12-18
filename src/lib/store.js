import { kvs, WhereConditions } from '@forge/kvs';

// All KVS keys live here so the data model in Plan.md section 9 has one home.
const K = {
  config: (projectKey) => `config#${projectKey}`,
  sample: () => 'sample#state',
  baseline: (projectKey, version) => `baseline#${projectKey}#${String(version).padStart(4, '0')}`,
  baselineCurrent: (projectKey) => `baseline-current#${projectKey}`,
};

// Project config: what Setup collected for one connected project.
// { projectKey, projectId, projectName, price, rate, currency, optionalLabel,
//   desk: { id, projectKey, projectId, requestTypeId, portalUrl, portalVisible },
//   approvers: [{ accountId, displayName }], requesters: [...],
//   contract: { pageId, title, url } | null, sample: bool, steps: { [name]: isoDate } }
export const getConfig = (projectKey) => kvs.get(K.config(projectKey));
export const saveConfig = (config) => kvs.set(K.config(config.projectKey), { ...config, updatedAt: new Date().toISOString() });
export const deleteConfig = (projectKey) => kvs.delete(K.config(projectKey));

export async function listConfigs() {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('config#')).limit(50);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}

// Merge a patch into a project config and stamp a finished setup step.
export async function updateConfig(projectKey, patch, step) {
  const current = (await getConfig(projectKey)) || { projectKey, steps: {} };
  const next = { ...current, ...patch, steps: { ...(current.steps || {}) } };
  if (step) next.steps[step] = new Date().toISOString();
  await saveConfig(next);
  return next;
}

// Sample state: ids of everything the sample created, so Remove can undo exactly that.
export const getSample = () => kvs.get(K.sample());
export const saveSample = (state) => kvs.set(K.sample(), state);
export const deleteSample = () => kvs.delete(K.sample());

// Baselines (F2): versioned snapshots plus a pointer to the current one.
export const getBaseline = (projectKey, version) => kvs.get(K.baseline(projectKey, version));
export async function getCurrentBaseline(projectKey) {
  const version = await kvs.get(K.baselineCurrent(projectKey));
  return version ? getBaseline(projectKey, version) : null;
}
export async function saveBaseline(baseline) {
  await kvs.set(K.baseline(baseline.projectKey, baseline.version), baseline);
  await kvs.set(K.baselineCurrent(baseline.projectKey), baseline.version);
}
export async function deleteBaselines(projectKey) {
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(`baseline#${projectKey}#`)).limit(50);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    await Promise.all(page.results.map((r) => kvs.delete(r.key)));
    cursor = page.nextCursor;
  } while (cursor);
  await kvs.delete(K.baselineCurrent(projectKey));
}

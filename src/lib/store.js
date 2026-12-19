import { kvs, WhereConditions } from '@forge/kvs';
import { notifyChange } from './live';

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

// ---- Trade Board (F4) and proposals (F5, F6) ----
// Draft: what the PM confirmed for a request before sending (scope item name and estimate).
// Proposal: { id, projectKey, requestKey, request, planHash, baselineVersion, options, clientOptions,
//             status: 'sent' | 'approved' | 'void' | 'declined' | 'superseded', chosenOptionId, sentBy, sentAt, ... }
const P = {
  draft: (requestKey) => `draft#${requestKey}`,
  proposal: (requestKey, id) => `proposal#${requestKey}#${id}`,
  proposalCurrent: (requestKey) => `proposal-current#${requestKey}`,
  meta: (name) => `meta#${name}`,
};

export const getDraft = (requestKey) => kvs.get(P.draft(requestKey));
export const saveDraft = (requestKey, draft) => kvs.set(P.draft(requestKey), { ...draft, updatedAt: new Date().toISOString() });

export async function getCurrentProposal(requestKey) {
  const id = await kvs.get(P.proposalCurrent(requestKey));
  return id ? kvs.get(P.proposal(requestKey, id)) : null;
}
export const getProposal = (requestKey, id) => kvs.get(P.proposal(requestKey, id));
export async function saveProposal(proposal, { current = true } = {}) {
  await kvs.set(P.proposal(proposal.requestKey, proposal.id), proposal);
  if (current) await kvs.set(P.proposalCurrent(proposal.requestKey), proposal.id);
  await notifyChange({ projectKey: proposal.projectKey, requestKey: proposal.requestKey, status: proposal.status });
}

export const getMeta = (name) => kvs.get(P.meta(name));
export const saveMeta = (name, value) => kvs.set(P.meta(name), value);

// ---- Deals (F7) and the ledger (F11) ----
// Deal: { id = approval id (unique), approvalKey, requestKey, projectKey, proposalId, status: 'pending' | 'held' | 'applied',
//         holdReason, steps: { [name]: value }, changes: [...], annex: { pageId, url } | null, createdAt, appliedAt }
const D = {
  deal: (approvalId) => `deal#${approvalId}`,
  dealForRequest: (requestKey) => `deal-request#${requestKey}`,
  ledger: (projectKey, at, id) => `ledger#${projectKey}#${at}#${id}`,
};
export const getDeal = (approvalId) => kvs.get(D.deal(approvalId));
export async function saveDeal(deal) {
  await kvs.set(D.deal(deal.id), deal);
  await kvs.set(D.dealForRequest(deal.requestKey), deal.id);
  await notifyChange({ projectKey: deal.projectKey, requestKey: deal.requestKey, status: `deal-${deal.status}` });
}
export async function getDealForRequest(requestKey) {
  const id = await kvs.get(D.dealForRequest(requestKey));
  return id ? getDeal(id) : null;
}
// Append-only: one key per entry, never overwritten.
export const appendLedger = (entry) => kvs.set(D.ledger(entry.projectKey, entry.at, entry.dealId), entry);
export async function listLedger(projectKey) {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(`ledger#${projectKey}#`)).limit(50);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

// Which connected project owns this client request? Matched by the desk's project key.
export async function configForRequest(requestKey) {
  const prefix = String(requestKey || '').replace(/-\d+$/, '');
  const configs = await listConfigs();
  return configs.find((c) => c.desk?.projectKey === prefix) || null;
}

// Only for Reset the sample: the sample's ledger starts over with the sample. Real projects never call this.
export async function clearLedger(projectKey) {
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(`ledger#${projectKey}#`)).limit(50);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    await Promise.all(page.results.map((r) => kvs.delete(r.key)));
    cursor = page.nextCursor;
  } while (cursor);
}

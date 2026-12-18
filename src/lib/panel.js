import { getConfig, getCurrentBaseline, getBaseline, listLedger } from './store';
import { loadPlan } from './trades';
import { explainItem } from './solver';
import { inCurrentScope, LATER_PHASE } from './scope-model';
import { ADDED_LABEL } from './deals';
import { jira, route } from './http';

// The issue panel (Plan.md F13): where one task stands in the deal, whether it could be traded, and its history.

export async function scopeStatus({ issueKey, projectKey }) {
  const config = await getConfig(projectKey);
  if (!config?.baselineVersion) return { connected: false };

  const [{ items }, current, first, ledger, issue] = await Promise.all([
    loadPlan(projectKey),
    getCurrentBaseline(projectKey),
    getBaseline(projectKey, 1),
    listLedger(projectKey),
    jira.app(route`/rest/api/3/issue/${issueKey}?fields=labels,issuetype`),
  ]);
  const item = items.find((i) => i.key === issueKey);
  if (!item) return { connected: true, planItem: false, issueType: issue.fields.issuetype?.name };

  const history = ledger
    .filter((e) => e.addedKey === issueKey || (e.swapped || []).includes(issueKey))
    .map((e) => ({
      at: e.at,
      requestKey: e.requestKey,
      requestSummary: e.requestSummary || null,
      role: e.addedKey === issueKey ? (e.kind === 'defer' ? 'added-later' : 'added') : 'moved',
      agreed: e.kind === 'goodwill' ? `Goodwill: ${e.reason}` : e.clientTitle,
      approver: e.approverName || null,
      annexUrl: e.annexUrl || null,
    }));

  const inScope = inCurrentScope(item, LATER_PHASE);
  const added = (issue.fields.labels || []).includes(ADDED_LABEL);
  const inFirst = Boolean(first?.items?.some((i) => i.key === issueKey));
  const inCurrent = Boolean(current?.items?.some((i) => i.key === issueKey));
  let state;
  if (added) state = inScope ? 'added' : 'added-later';
  else if (!inScope) state = history.some((h) => h.role === 'moved') ? 'swapped' : 'later';
  else if (inFirst || inCurrent) state = 'in-scope';
  else state = 'unplanned';

  // Unplanned work is not in the contract, so a trade check would mislead; the panel suggests what to do instead.
  const check = inScope && state !== 'unplanned' ? explainItem(items, issueKey) : null;
  return {
    connected: true,
    planItem: true,
    state,
    projectName: config.projectName,
    baselineVersion: current?.version || null,
    lockedAt: current?.createdAt || null,
    item: { key: item.key, summary: item.summary, estimateH: item.estimateH, status: item.status, optional: item.optional, versions: item.versions },
    trade: check ? { swappable: check.swappable, reasons: check.reasons.map((r) => r.text), alsoMoves: check.closure.slice(1) } : null,
    history,
  };
}

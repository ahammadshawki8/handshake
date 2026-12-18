import { jira, route } from './http';
import { getConfig, getCurrentBaseline } from './store';
import { readItems } from './scope';
import { planHash, inCurrentScope } from './scope-model';
import { findTrades, evaluateSwap } from './solver';
import { planSnapshot } from './proposal-model';

// F3 service: the solver on a project's live plan. Used by the Trade Board, the Rovo actions and the self-test.

export async function loadPlan(projectKey) {
  const config = await getConfig(projectKey);
  if (!config) throw new Error(`Handshake is not set up for ${projectKey}. Open Handshake setup first.`);
  const baseline = await getCurrentBaseline(projectKey);
  if (!baseline) throw new Error(`Lock the approved scope of ${projectKey} in Handshake setup first.`);
  const items = await readItems(projectKey, { optionalLabel: config.optionalLabel });
  return { config, baseline, items, hash: planHash(items, config) };
}

function checkRequest({ summary, estimateH }) {
  const s = String(summary || '').trim();
  const h = Number(estimateH);
  if (!s) throw new Error('Describe the request in a few words.');
  if (!(h > 0) || h > 1000) throw new Error('Enter an estimate between 0 and 1000 hours.');
  return { summary: s.slice(0, 200), estimateH: h };
}

export async function tradesForProject({ projectKey, summary, estimateH, maxPay = null }) {
  const request = checkRequest({ summary, estimateH });
  const { config, baseline, items, hash } = await loadPlan(projectKey);
  const result = findTrades({ items, request, rate: config.rate, maxPay });
  const scope = items.filter((i) => inCurrentScope(i));
  return {
    ...result,
    projectKey,
    currency: config.currency || 'USD',
    price: config.price,
    budgetH: config.price / config.rate,
    planHash: hash,
    planItems: planSnapshot(items),
    baseline: { version: baseline.version, hash: baseline.hash, changedSinceLock: baseline.hash !== hash },
    scope: scope.map((i) => ({ key: i.key, summary: i.summary, estimateH: i.estimateH, optional: i.optional, statusCategory: i.statusCategory })),
  };
}

export async function evaluateForProject({ projectKey, keys, summary, estimateH }) {
  const request = checkRequest({ summary, estimateH });
  const { config, items, hash } = await loadPlan(projectKey);
  return { ...evaluateSwap({ items, keys: keys || [], request, rate: config.rate }), planHash: hash };
}

// Can this person see the project? Used before showing trades to anyone, since the app reads Jira as itself.
export async function canBrowseProject(accountId, projectKey) {
  if (!accountId) return false;
  const p = await jira.app(route`/rest/api/3/project/${projectKey}`);
  const res = await jira.app(route`/rest/api/3/permissions/check`, {
    method: 'POST',
    body: { accountId, projectPermissions: [{ permissions: ['BROWSE_PROJECTS'], projects: [Number(p.id)] }] },
  });
  const allowed = (res.projectPermissions || []).find((x) => x.permission === 'BROWSE_PROJECTS');
  return Boolean(allowed && (allowed.projects || []).map(String).includes(String(p.id)));
}

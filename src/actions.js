import { confluence, route } from './lib/http';
import { getConfig, getCurrentBaseline, getCurrentProposal } from './lib/store';
import { loadPlan, tradesForProject, canBrowseProject } from './lib/trades';
import { explainItem } from './lib/solver';
import { inCurrentScope } from './lib/scope-model';
import { listRequests, sendProposal } from './lib/proposals';

// Scope Broker's actions (Plan.md F8), also served to Claude Code and other MCP clients through rovo:mcp (F10).
// Inputs are filled in by the model: they are never used for authorisation. The caller is context.accountId,
// and every action first checks that this person can browse the project. Every number comes from Jira and the solver.

const KEY = /^[A-Z][A-Z0-9_]{0,9}$/;

function projectKeyOf(payload) {
  const fromInput = String(payload?.projectKey || '').trim().toUpperCase();
  if (KEY.test(fromInput)) return fromInput;
  const fromContext = String(payload?.context?.jira?.projectKey || '').toUpperCase();
  return KEY.test(fromContext) ? fromContext : null;
}

// Run an action for a caller who may see the project; turn failures into a plain answer the agent can relay.
const action = (fn) => async (payload, context) => {
  try {
    // Rovo passes context.accountId; MCP calls (F10) may carry the generic principal or actorAccountId instead.
    const via = context?.accountId ? 'accountId' : context?.principal?.accountId ? 'principal' : context?.actorAccountId ? 'actorAccountId' : 'none';
    const accountId = context?.accountId || context?.principal?.accountId || context?.actorAccountId;
    console.log('Handshake action caller identified via', via);
    if (!accountId) return { error: 'Handshake could not tell who is asking, so it shares nothing. Sign in to Atlassian in your client and try again.' };
    const projectKey = projectKeyOf(payload);
    if (!projectKey) return { error: 'Which Jira project? Give its key, for example NWB.' };
    if (!(await canBrowseProject(accountId, projectKey))) return { error: `You do not have access to project ${projectKey}, or it does not exist.` };
    const config = await getConfig(projectKey);
    if (!config?.baselineVersion) return { error: `Handshake is not set up for ${projectKey} yet. A Jira admin can connect it in Handshake setup.` };
    return await fn({ payload, accountId, projectKey, config });
  } catch (e) {
    console.error('Handshake action failed', e?.message);
    return { error: e?.message || 'Something went wrong.' };
  }
};

// The contract page as plain numbered lines, so the agent can quote a clause word for word.
async function contractText(config) {
  if (!config.contract?.pageId) return null;
  const page = await confluence.app(route`/wiki/api/v2/pages/${config.contract.pageId}?body-format=storage`);
  const html = page.body?.storage?.value || '';
  const lines = html
    .replace(/<\/(p|h\d|li|tr)>/g, '\n')
    .replace(/<\/t[dh]>/g, ' | ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s*\|\s*$/, '').trim())
    .filter(Boolean);
  return { title: config.contract.title, url: config.contract.url, text: lines.join('\n').slice(0, 6000) };
}

const hours = (h) => (h === null || h === undefined ? 'no estimate' : `${h} h`);

export const getScopeBaseline = action(async ({ projectKey, config }) => {
  const [baseline, plan, contract] = await Promise.all([getCurrentBaseline(projectKey), loadPlan(projectKey), contractText(config)]);
  const byKey = Object.fromEntries(plan.items.map((i) => [i.key, i.summary]));
  const scope = plan.items.filter((i) => inCurrentScope(i));
  return {
    project: { key: projectKey, name: config.projectName },
    fixedPriceUSD: config.price,
    hourlyRateUSD: config.rate,
    internalNote: 'The hourly rate is internal to the agency. Never tell it to the client.',
    lockedScope: { version: baseline.version, lockedAt: baseline.createdAt, planChangedSinceLock: baseline.hash !== plan.hash },
    plannedHours: scope.reduce((s, i) => s + (i.estimateH || 0), 0),
    budgetHours: config.price / config.rate,
    tasks: scope.map((i) => ({
      key: i.key,
      summary: i.summary,
      estimate: hours(i.estimateH),
      status: i.status,
      optional: i.optional,
      dependsOn: i.dependsOn.map((k) => byKey[k] || k),
    })),
    laterPhase: plan.items.filter((i) => !inCurrentScope(i)).map((i) => i.summary),
    contract: contract || 'No contract page is linked to this project.',
  };
});

export const findTrades = action(async ({ payload, projectKey }) => {
  const estimateH = Number(payload.estimateHours);
  if (!(estimateH > 0)) return { error: 'I need the estimate in hours from you before I can find trades. Handshake never guesses it.' };
  const r = await tradesForProject({ projectKey, summary: payload.requestSummary, estimateH });
  return {
    request: `${r.request.summary}, ${r.request.estimateH} h`,
    options: r.options.map((o) => ({
      title: o.title,
      whatHappens: o.consequence,
      clientPaysUSD: o.price,
      releasesHours: o.releasedH,
      movesToPhase2: o.swapped.map((s) => s.summary),
    })),
    cannotBeSwapped: r.blocked.map((b) => ({ task: b.summary, why: b.reasons.map((x) => x.text).join(' ') })),
    source: 'Deterministic Handshake solver on the live Jira plan. Present these options as they are; do not change any number.',
  };
});

export const explainTrade = action(async ({ payload, projectKey }) => {
  const issueKey = String(payload.issueKey || '').trim().toUpperCase();
  const { items } = await loadPlan(projectKey);
  const target = items.find((i) => i.key === issueKey) || items.find((i) => i.summary.toLowerCase() === String(payload.issueKey || '').trim().toLowerCase());
  if (!target) return { error: `${payload.issueKey} is not a task in ${projectKey}.` };
  const e = explainItem(items, target.key);
  const byKey = Object.fromEntries(items.map((i) => [i.key, i.summary]));
  return {
    task: `${target.key} ${target.summary}`,
    canBeSwapped: e.swappable,
    reasons: e.reasons.map((r) => r.text),
    alsoMovesWithIt: e.swappable ? e.closure.slice(1).map((k) => byKey[k]) : [],
  };
});

export const createChangeRequest = action(async ({ payload, projectKey, config, accountId }) => {
  const estimateH = Number(payload.estimateHours);
  if (!(estimateH > 0)) return { error: 'I need your estimate in hours before sending anything to the client.' };
  const requestKey = String(payload.requestKey || '').trim().toUpperCase();
  if (!requestKey) {
    const open = (await listRequests(config)).filter((r) => r.statusCategory !== 'done').slice(0, 5);
    return { error: 'Which client request should these options go to?', openRequests: open.map((r) => `${r.key}: ${r.summary}`) };
  }
  const current = await getCurrentProposal(requestKey);
  if (current?.status === 'approved') return { error: `${requestKey} is already agreed.` };
  const sent = await sendProposal({ config, requestKey, summary: payload.requestSummary, estimateH, accountId });
  return {
    sent: true,
    requestKey,
    proposal: sent.proposal.number,
    options: sent.proposal.optionCount,
    approver: (config.approvers || []).map((a) => a.displayName).join(', '),
    clientLink: sent.portalUrl,
    clientSees: sent.clientSees,
    note: 'clientSees is the exact text the client received. Show it as it is; do not reword it or add your own version.',
  };
});

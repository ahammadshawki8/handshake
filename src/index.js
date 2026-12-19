import Resolver from '@forge/resolver';
import { listConfigs, getConfig, deleteConfig, deleteBaselines, getCurrentBaseline, listLedger } from './lib/store';
import { readItems, setOptional, lockBaseline, scopeSummary } from './lib/scope';
import {
  listProjects,
  connectProject,
  listDesks,
  createDesk,
  useExistingDesk,
  ensureRequestType,
  setClientPeople,
  searchPages,
  linkContract,
} from './lib/onboarding';
import { runSampleStep, sampleStatus, removeSample, resetSample } from './lib/sample';
import { jira, route } from './lib/http';
import { tradesForProject, evaluateForProject, canBrowseProject, loadPlan } from './lib/trades';
import { affectedBy } from './lib/graph';
import { scopeStatus } from './lib/panel';
import { applyGoodwill, ledgerTotals, dealSummary } from './lib/deals';
import { listRequests, getRequest, rememberDraft, sendProposal, proposalStatus, applyAnyway } from './lib/proposals';
import { getClientView, approveOption, declineOptions, makeOffer, answerCounter } from './lib/client';
import { acceptOffer, counterOffer, declineOffer } from './lib/negotiation';
import { subscribeToken, boardChannel, requestChannel } from './lib/live';

const resolver = new Resolver();

const ADMIN = 'handshake-admin';

// Run a resolver body and turn expected failures into { error } for the UI.
// The Forge consent error is re-thrown on purpose: left uncaught, Jira shows the "Allow access" prompt.
const safe = (fn) => async (req) => {
  try {
    return { ok: true, data: await fn(req) };
  } catch (e) {
    if (e?.name === 'NEEDS_AUTHENTICATION_ERR') throw e;
    console.error('Handshake resolver error', e?.status || '', e?.message);
    return { ok: false, error: e?.message || String(e), status: e?.status || null };
  }
};

// Setup acts as the app (no consent prompt for admins or judges), so it checks the caller itself:
// only the admin page may call it, and only for someone Jira says is a Jira administrator.
// Every resolver shares one function, so without this a portal customer could call setup.
export async function isJiraAdmin(accountId) {
  if (!accountId) return false;
  const res = await jira.app(route`/rest/api/3/permissions/check`, { method: 'POST', body: { accountId, globalPermissions: ['ADMINISTER'] } });
  return (res.globalPermissions || []).includes('ADMINISTER');
}

const adminOnly = (fn) =>
  safe(async (req) => {
    if (req.context?.moduleKey !== ADMIN) throw new Error('This action is only available on the Handshake setup page.');
    if (!(await isJiraAdmin(req.context?.accountId))) throw new Error('Only Jira administrators can change Handshake setup.');
    return fn(req);
  });

resolver.define('ping', ({ context }) => ({ ok: true, moduleKey: context.moduleKey }));

// ---- Setup: overview ----
resolver.define(
  'setup.overview',
  adminOnly(async () => {
    const [configs, sample] = await Promise.all([listConfigs(), sampleStatus()]);
    return { configs: configs.sort((a, b) => (a.projectName || '').localeCompare(b.projectName || '')), sample };
  }),
);

// ---- Setup: use with my project ----
resolver.define('setup.projects', adminOnly(() => listProjects()));

resolver.define(
  'setup.scope',
  adminOnly(async ({ payload }) => {
    const config = await getConfig(payload.projectKey);
    const items = await readItems(payload.projectKey, { optionalLabel: config?.optionalLabel });
    const baseline = await getCurrentBaseline(payload.projectKey);
    return {
      config,
      items,
      summary: scopeSummary(items, config || { price: 0, rate: 0 }),
      baseline: baseline ? { version: baseline.version, createdAt: baseline.createdAt, hash: baseline.hash } : null,
    };
  }),
);

resolver.define('setup.connect', adminOnly(({ payload }) => connectProject(payload)));

resolver.define(
  'setup.setOptional',
  adminOnly(async ({ payload }) => {
    const config = await getConfig(payload.projectKey);
    await setOptional(payload.issueKeys || [], Boolean(payload.optional), config?.optionalLabel);
    return { updated: (payload.issueKeys || []).length };
  }),
);

resolver.define('setup.desks', adminOnly(() => listDesks()));
resolver.define('setup.createDesk', adminOnly(({ payload, context }) => createDesk({ projectKey: payload.projectKey, leadAccountId: context.accountId })));
resolver.define('setup.useDesk', adminOnly(({ payload }) => useExistingDesk(payload)));
resolver.define('setup.requestType', adminOnly(({ payload }) => ensureRequestType(payload)));
resolver.define(
  'setup.people',
  adminOnly(({ payload, context }) => setClientPeople({ ...payload, currentAccountId: context.accountId })),
);
resolver.define('setup.searchPages', adminOnly(({ payload }) => searchPages(payload.query)));
resolver.define('setup.linkContract', adminOnly(({ payload }) => linkContract(payload)));

resolver.define(
  'setup.lock',
  adminOnly(async ({ payload, context }) => {
    const config = await getConfig(payload.projectKey);
    if (!config) throw new Error('Connect the project first.');
    const b = await lockBaseline(config, { lockedBy: context.accountId });
    return { version: b.version, hash: b.hash, createdAt: b.createdAt, items: b.items.length };
  }),
);

// Forget a project in Handshake. Jira, JSM and Confluence data stay untouched.
resolver.define(
  'setup.disconnect',
  adminOnly(async ({ payload }) => {
    await deleteBaselines(payload.projectKey);
    await deleteConfig(payload.projectKey);
    return { disconnected: payload.projectKey };
  }),
);

// ---- Trade Board (F3 now, F4 builds the screen) ----
const BOARD = 'handshake-trade-board';
// The app reads Jira as itself, so the board checks the viewer may see the project first.
const boardOnly = (fn) =>
  safe(async (req) => {
    if (req.context?.moduleKey !== BOARD) throw new Error('This action is only available on the Trade Board.');
    const projectKey = req.context?.extension?.project?.key;
    if (!projectKey || !(await canBrowseProject(req.context?.accountId, projectKey))) throw new Error('You cannot see this project.');
    return fn({ ...req, projectKey });
  });

resolver.define(
  'board.overview',
  boardOnly(async ({ projectKey, context }) => {
    const config = await getConfig(projectKey);
    if (!config?.baselineVersion) return { connected: false, projectKey, isAdmin: await isJiraAdmin(context.accountId) };
    return {
      connected: true,
      projectKey,
      projectName: config.projectName,
      price: config.price,
      rate: config.rate,
      currency: config.currency || 'USD',
      approvers: config.approvers || [],
      deskKey: config.desk?.projectKey,
      requests: await listRequests(config),
    };
  }),
);

const boardConfig = async (projectKey) => {
  const config = await getConfig(projectKey);
  if (!config?.baselineVersion) throw new Error('Finish Handshake setup for this project first.');
  return config;
};

resolver.define('board.request', boardOnly(async ({ payload, projectKey }) => getRequest(await boardConfig(projectKey), payload.requestKey)));

resolver.define(
  'board.findTrades',
  boardOnly(async ({ payload, projectKey }) => {
    const result = await tradesForProject({ ...payload, projectKey });
    if (payload.requestKey) {
      const config = await boardConfig(projectKey);
      await getRequest(config, payload.requestKey); // proves the request belongs to this project's desk
      await rememberDraft(payload.requestKey, result.request);
    }
    return result;
  }),
);

resolver.define(
  'board.affected',
  boardOnly(async ({ payload, projectKey, context }) => {
    const { items } = await loadPlan(projectKey);
    // cloudId for the work item ARIs: from the context, or from installContext (ari:cloud:jira::site/<cloudId>).
    const cloudId = context.cloudId || /site\/([^/]+)/.exec(context.installContext || '')?.[1];
    return affectedBy({ items, keys: (payload.keys || []).slice(0, 20), accountId: context.accountId, cloudId });
  }),
);

resolver.define('board.evaluateSwap', boardOnly(({ payload, projectKey }) => evaluateForProject({ ...payload, projectKey })));

resolver.define(
  'board.send',
  boardOnly(async ({ payload, projectKey, context }) =>
    sendProposal({
      config: await boardConfig(projectKey),
      requestKey: payload.requestKey,
      summary: payload.summary,
      estimateH: payload.estimateH,
      accountId: context.accountId,
      picks: payload.picks,
      customKeys: payload.customKeys,
    }),
  ),
);

// Negotiation: answer the client's offer from the Trade Board.
resolver.define('board.acceptOffer', boardOnly(async ({ payload, projectKey }) => acceptOffer({ config: await boardConfig(projectKey), requestKey: payload.requestKey })));
resolver.define(
  'board.counterOffer',
  boardOnly(async ({ payload, projectKey, context }) =>
    counterOffer({ config: await boardConfig(projectKey), requestKey: payload.requestKey, price: payload.price, note: payload.note, accountId: context.accountId }),
  ),
);
resolver.define('board.declineOffer', boardOnly(async ({ payload, projectKey }) => declineOffer({ config: await boardConfig(projectKey), requestKey: payload.requestKey, note: payload.note })));

resolver.define(
  'board.ledger',
  boardOnly(async ({ projectKey }) => {
    const config = await boardConfig(projectKey);
    const entries = await listLedger(projectKey);
    return { totals: ledgerTotals(entries, config), entries, price: config.price, currency: config.currency || 'USD' };
  }),
);

resolver.define(
  'board.goodwill',
  boardOnly(async ({ payload, projectKey, context }) => {
    const config = await boardConfig(projectKey);
    await getRequest(config, payload.requestKey); // proves the request belongs to this project's desk
    return dealSummary(await applyGoodwill({ config, requestKey: payload.requestKey, summary: payload.summary, estimateH: payload.estimateH, reason: payload.reason, accountId: context.accountId }));
  }),
);

resolver.define('board.applyAnyway', boardOnly(async ({ payload, projectKey }) => applyAnyway(await boardConfig(projectKey), payload.requestKey)));
// Live updates: a subscribe token for this project's channel, only after boardOnly checked the viewer.
resolver.define('board.live', boardOnly(({ projectKey }) => subscribeToken(boardChannel(projectKey))));

resolver.define('board.proposal', boardOnly(async ({ payload, projectKey }) => proposalStatus(await boardConfig(projectKey), payload.requestKey)));

// ---- Issue panel (F13) ----
resolver.define(
  'panel.status',
  safe(async ({ context }) => {
    if (context?.moduleKey !== 'handshake-scope-panel') throw new Error('This action is only available in the Handshake scope panel.');
    const issueKey = context.extension?.issue?.key;
    const projectKey = context.extension?.project?.key || String(issueKey || '').replace(/-\d+$/, '');
    if (!issueKey || !(await canBrowseProject(context.accountId, projectKey))) throw new Error('You cannot see this work item.');
    return scopeStatus({ issueKey, projectKey });
  }),
);

// ---- Client view in the portal (F5, F6) ----
// The request key always comes from the Forge context, never from the payload, and the viewer is context.accountId.
const CLIENT = 'handshake-client-view';
const clientOnly = (fn) =>
  safe(async (req) => {
    if (req.context?.moduleKey !== CLIENT) throw new Error('This action is only available in the client portal.');
    const requestKey = req.context?.extension?.request?.key;
    if (!requestKey) throw new Error('Open this from a request in the portal.');
    return fn({ ...req, requestKey, accountId: req.context.accountId });
  });

resolver.define('client.view', clientOnly(({ requestKey, accountId }) => getClientView({ requestKey, accountId })));
resolver.define('client.approve', clientOnly(({ requestKey, accountId, payload }) => approveOption({ requestKey, accountId, optionId: payload.optionId })));
resolver.define('client.decline', clientOnly(({ requestKey, accountId, payload }) => declineOptions({ requestKey, accountId, note: payload.note })));
resolver.define(
  'client.offer',
  clientOnly(({ requestKey, accountId, payload }) => makeOffer({ requestKey, accountId, optionId: payload.optionId, price: payload.price, note: payload.note })),
);
resolver.define('client.answerCounter', clientOnly(({ requestKey, accountId, payload }) => answerCounter({ requestKey, accountId, accept: Boolean(payload.accept) })));

// The client view listens on its own request's channel only.
resolver.define('client.live', clientOnly(({ requestKey }) => subscribeToken(requestChannel(requestKey))));

// ---- Dashboard gadget: scope health across the projects this viewer can see ----
const GADGET = 'handshake-scope-health';
resolver.define(
  'gadget.summary',
  safe(async ({ context }) => {
    if (context?.moduleKey !== GADGET) throw new Error('This action is only available in the Handshake dashboard gadget.');
    const configs = (await listConfigs()).filter((c) => c.baselineVersion);
    const visible = [];
    for (const c of configs) {
      if (await canBrowseProject(context.accountId, c.projectKey)) visible.push(c);
    }
    const projects = await Promise.all(
      visible.map(async (c) => {
        const [entries, requests] = await Promise.all([listLedger(c.projectKey), listRequests(c).catch(() => [])]);
        const open = requests.filter((r) => r.statusCategory !== 'done');
        return {
          projectKey: c.projectKey,
          projectName: c.projectName,
          sample: Boolean(c.sample),
          price: c.price,
          totals: ledgerTotals(entries, c),
          openRequests: open.length,
          waiting: open.filter((r) => r.proposal?.status === 'sent').length,
          needsAction: open.filter((r) => !r.proposal || r.proposal.status === 'void' || r.proposal.status === 'declined').length,
        };
      }),
    );
    return { projects: projects.sort((a, b) => b.totals.coveredUSD - a.totals.coveredUSD) };
  }),
);

// ---- Setup: sample data ----
resolver.define('sample.status', adminOnly(() => sampleStatus()));
resolver.define('sample.step', adminOnly(({ payload, context }) => runSampleStep(payload.step, { accountId: context.accountId })));
resolver.define('sample.remove', adminOnly(() => removeSample()));
resolver.define('sample.reset', adminOnly(({ context }) => resetSample({ accountId: context.accountId })));

export const handler = resolver.getDefinitions();

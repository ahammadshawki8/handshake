// Developer self-test (web trigger): runs setup steps as the app from the command line.
// It answers only where the encrypted variable HS_SELFTEST_TOKEN is set (the `ashfaq` dev environment),
// and only to a request carrying that token. Remove this module before distribution (Plan.md section 16).
import { runSampleStep, sampleStatus, removeSample, resetSample } from './lib/sample';
import { listProjects, searchPages } from './lib/onboarding';
import { isJiraAdmin } from './index';
import { tradesForProject, evaluateForProject, canBrowseProject } from './lib/trades';
import { lockBaseline } from './lib/scope';
import { getConfig } from './lib/store';
import { sendProposal, approversFieldId } from './lib/proposals';
import { getClientView, approveOption } from './lib/client';
import { getCurrentProposal, saveProposal, getDealForRequest } from './lib/store';
import { enqueueDeal } from './lib/deals';
import * as actions from './actions';
import api from '@forge/api';
import { affectedBy } from './lib/graph';
import { scopeStatus } from './lib/panel';
import { applyGoodwill, ledgerTotals } from './lib/deals';
import { listLedger } from './lib/store';
import { loadPlan } from './lib/trades';
import { jira, route } from './lib/http';

async function throwaway(config, summary) {
  const r = await jira.app(route`/rest/servicedeskapi/request`, {
    method: 'POST',
    body: { serviceDeskId: config.desk.id, requestTypeId: config.desk.requestTypeId, raiseOnBehalfOf: config.requesters[0].accountId, requestFieldValues: { summary } },
  });
  return r.issueKey;
}

// F5 + F6 on throwaway requests: client view for approver and requester, a real approval, and a refused stale one.
async function clientCheck(projectKey, accountId) {
  const config = await getConfig(projectKey);
  const sam = config.requesters[0].accountId;
  const out = {};
  const a = await throwaway(config, '[Test] approve check');
  const b = await throwaway(config, '[Test] stale check');
  try {
    await sendProposal({ config, requestKey: a, summary: 'Approve check', estimateH: 12, accountId });
    const asOlivia = await getClientView({ requestKey: a, accountId });
    const asSam = await getClientView({ requestKey: a, accountId: sam });
    out.olivia = { state: asOlivia.state, canChoose: asOlivia.canChoose, titles: asOlivia.options.map((o) => o.title) };
    out.sam = { state: asSam.state, canChoose: asSam.canChoose };
    const approved = await approveOption({ requestKey: a, accountId, optionId: 'option-2' });
    await new Promise((r) => setTimeout(r, 2000));
    const ap = await jira.app(route`/rest/servicedeskapi/request/${a}/approval`);
    out.approve = { state: approved.state, chosen: approved.options.find((o) => o.id === approved.chosenOptionId)?.title, jsm: ap.values.map((v) => v.finalDecision) };

    await sendProposal({ config, requestKey: b, summary: 'Stale check', estimateH: 12, accountId });
    const p = await getCurrentProposal(b);
    // Simulate a developer starting the Blog after the options were sent.
    await saveProposal({ ...p, planHash: 'stale', planItems: p.planItems.map((i) => (i.summary === 'Blog' ? { ...i, status: 'To Do', statusCategory: 'indeterminate' } : i)) });
    const refused = await approveOption({ requestKey: b, accountId, optionId: 'option-2' });
    const after = await getCurrentProposal(b);
    const issue = await jira.app(route`/rest/api/3/issue/${b}?fields=${await approversFieldId()}`);
    const comments = await jira.app(route`/rest/servicedeskapi/request/${b}/comment`);
    const ap2 = await jira.app(route`/rest/servicedeskapi/request/${b}/approval`);
    out.stale = {
      state: refused.state,
      notice: refused.notice,
      voidReason: after.voidReason,
      approversLeft: (issue.fields[await approversFieldId()] || []).length,
      jsm: ap2.values.map((v) => v.finalDecision),
      comments: comments.values.map((c) => `${c.public ? 'public' : 'internal'}: ${c.body}`),
    };
  } finally {
    for (const k of [a, b]) await jira.appRaw(route`/rest/api/3/issue/${k}`, { method: 'DELETE', allow: [404] });
  }
  return out;
}

// Send a proposal on a throwaway request, read back the native approval and the comment, then delete the request.
async function sendCheck(projectKey, accountId) {
  const config = await getConfig(projectKey);
  const created = await jira.app(route`/rest/servicedeskapi/request`, {
    method: 'POST',
    body: { serviceDeskId: config.desk.id, requestTypeId: config.desk.requestTypeId, raiseOnBehalfOf: config.requesters[0].accountId, requestFieldValues: { summary: '[Test] send check' } },
  });
  const key = created.issueKey;
  try {
    const sent = await sendProposal({ config, requestKey: key, summary: 'Send check', estimateH: 12, accountId });
    await new Promise((r) => setTimeout(r, 2000));
    const approvals = await jira.app(route`/rest/servicedeskapi/request/${key}/approval`);
    const comments = await jira.app(route`/rest/servicedeskapi/request/${key}/comment`);
    return {
      key,
      proposal: sent.proposal,
      portalUrl: sent.portalUrl,
      approvers: (approvals.values || []).map((a) => ({ decision: a.finalDecision, approvers: a.approvers.map((x) => x.approver.displayName) })),
      comments: (comments.values || []).map((c) => ({ public: c.public, body: c.body, author: c.author?.displayName })),
    };
  } finally {
    await jira.appRaw(route`/rest/api/3/issue/${key}`, { method: 'DELETE', allow: [404] });
  }
}

const reply = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(body) });
const q = (req, name) => (req.queryParameters?.[name] || [])[0];

export async function run(req) {
  const token = process.env.HS_SELFTEST_TOKEN;
  if (!token || q(req, 'token') !== token) return reply(404, { error: 'not found' });
  try {
    const action = q(req, 'action');
    if (action === 'projects') return reply(200, await listProjects());
    if (action === 'search') return reply(200, await searchPages(q(req, 'query') || ''));
    if (action === 'admin') return reply(200, { accountId: q(req, 'accountId'), admin: await isJiraAdmin(q(req, 'accountId')) });
    if (action === 'trades') return reply(200, await tradesForProject({ projectKey: q(req, 'project'), summary: q(req, 'summary'), estimateH: q(req, 'hours') }));
    if (action === 'evaluate') return reply(200, await evaluateForProject({ projectKey: q(req, 'project'), keys: (q(req, 'keys') || '').split(','), summary: q(req, 'summary'), estimateH: q(req, 'hours') }));
    if (action === 'browse') return reply(200, { browse: await canBrowseProject(q(req, 'accountId'), q(req, 'project')) });
    if (action === 'lock') return reply(200, await lockBaseline(await getConfig(q(req, 'project')), { lockedBy: q(req, 'accountId') }).then((b) => ({ version: b.version, hash: b.hash })));
    if (action === 'sendcheck') return reply(200, await sendCheck(q(req, 'project'), q(req, 'accountId')));
    if (action === 'clientcheck') return reply(200, await clientCheck(q(req, 'project'), q(req, 'accountId')));
    if (action === 'inspect') {
      const key = q(req, 'request');
      const p = await getCurrentProposal(key);
      const approvals = await jira.app(route`/rest/servicedeskapi/request/${key}/approval`);
      return reply(200, {
        proposal: p && { number: p.number, status: p.status, chosen: p.chosenOptionId, applied: p.applied || false, approvalId: p.approvalId || null, voidReason: p.voidReason || null },
        jsm: (approvals.values || []).map((a) => ({ id: a.id, decision: a.finalDecision })),
        deal: await getDealForRequest(key),
      });
    }
    if (action === 'enqueue') return reply(200, await enqueueDeal({ requestKey: q(req, 'request'), approvalId: q(req, 'approval'), source: 'selftest' }).then(() => ({ queued: true })));
    if (action === 'reset') return reply(200, await resetSample({ accountId: q(req, 'accountId') }));
    if (action === 'send') {
      const config = await getConfig(q(req, 'project'));
      return reply(200, await sendProposal({ config, requestKey: q(req, 'request'), summary: q(req, 'summary'), estimateH: q(req, 'hours'), accountId: q(req, 'accountId') }));
    }
    if (action === 'approve') return reply(200, await approveOption({ requestKey: q(req, 'request'), accountId: q(req, 'accountId'), optionId: q(req, 'option') }));
    if (action === 'clientview') return reply(200, await getClientView({ requestKey: q(req, 'request'), accountId: q(req, 'accountId') }));
    if (action === 'rovo') {
      const fn = actions[q(req, 'fn')];
      if (!fn) return reply(400, { error: 'unknown action function' });
      const payload = { projectKey: q(req, 'project'), requestSummary: q(req, 'summary'), estimateHours: q(req, 'hours'), issueKey: q(req, 'issue'), requestKey: q(req, 'request') };
      return reply(200, await fn(payload, { accountId: q(req, 'accountId') }));
    }
    if (action === 'twg') {
      const query = q(req, 'query') || 'query hs($id: ID!) { jiraWorkItemHierarchy(id: $id, kinds: [BLOCKED_BY, BLOCKS]) { edges { node { __typename ... on JiraWorkItem { id title } } } } }';
      const vars = JSON.parse(q(req, 'vars') || '{}');
      const who = q(req, 'accountId');
      const client = who ? api.asUser(who) : api.asApp();
      const res = await client.requestTeamworkGraph(query, vars);
      return reply(200, { status: res.status, body: await res.json().catch(() => null) });
    }
    if (action === 'affected') {
      const { items } = await loadPlan(q(req, 'project'));
      return reply(200, await affectedBy({ items, keys: (q(req, 'keys') || '').split(','), accountId: q(req, 'accountId'), cloudId: q(req, 'cloud') }));
    }
    if (action === 'panel') return reply(200, await scopeStatus({ issueKey: q(req, 'issue'), projectKey: q(req, 'project') }));
    if (action === 'goodwill') {
      const config = await getConfig(q(req, 'project'));
      const key = await throwaway(config, q(req, 'ask') || 'Can you add a favicon?');
      const deal = await applyGoodwill({ config, requestKey: key, summary: q(req, 'summary'), estimateH: q(req, 'hours'), reason: q(req, 'reason'), accountId: q(req, 'accountId') });
      return reply(200, { requestKey: key, status: deal.status, changes: deal.changes });
    }
    if (action === 'ledger') {
      const config = await getConfig(q(req, 'project'));
      const entries = await listLedger(config.projectKey);
      return reply(200, { totals: ledgerTotals(entries, config), entries: entries.map((e) => `${e.kind} ${e.requestKey} added ${e.addedH}h traded ${e.releasedH}h paid ${e.paidUSD}${e.reason ? ' reason: ' + e.reason : ''}`) });
    }
    if (action === 'status') return reply(200, await sampleStatus());
    if (action === 'step') return reply(200, await runSampleStep(q(req, 'step'), { accountId: q(req, 'accountId') }));
    if (action === 'remove') return reply(200, await removeSample());
    return reply(400, { error: 'unknown action' });
  } catch (e) {
    return reply(500, { error: e?.message || String(e), status: e?.status || null });
  }
}

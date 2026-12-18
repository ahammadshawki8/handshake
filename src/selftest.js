// Developer self-test (web trigger): runs setup steps as the app from the command line.
// It answers only where the encrypted variable HS_SELFTEST_TOKEN is set (the `ashfaq` dev environment),
// and only to a request carrying that token. Remove this module before distribution (Plan.md section 16).
import { runSampleStep, sampleStatus, removeSample } from './lib/sample';
import { listProjects, searchPages } from './lib/onboarding';
import { isJiraAdmin } from './index';
import { tradesForProject, evaluateForProject, canBrowseProject } from './lib/trades';
import { lockBaseline } from './lib/scope';
import { getConfig } from './lib/store';
import { sendProposal } from './lib/proposals';
import { jira, route } from './lib/http';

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
    if (action === 'status') return reply(200, await sampleStatus());
    if (action === 'step') return reply(200, await runSampleStep(q(req, 'step'), { accountId: q(req, 'accountId') }));
    if (action === 'remove') return reply(200, await removeSample());
    return reply(400, { error: 'unknown action' });
  } catch (e) {
    return reply(500, { error: e?.message || String(e), status: e?.status || null });
  }
}

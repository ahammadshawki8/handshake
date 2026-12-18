import { jira, route } from './http';
import { getDraft, saveDraft, getCurrentProposal, saveProposal, getMeta, saveMeta, getDealForRequest } from './store';
import { dealSummary, enqueueDeal } from './deals';
import { tradesForProject } from './trades';
import { clientOptions } from './proposal-model';
import { siteUrl } from './onboarding';

// Trade Board service (Plan.md F4) and proposal creation (the "Send to client" half of F5 and F6).

const REQUEST_FIELDS = ['summary', 'reporter', 'created', 'status', 'description'];

// Plain text from Atlassian Document Format, enough to show a client's request.
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  const inner = (node.content || []).map(adfToText).join('');
  return ['paragraph', 'heading', 'listItem', 'blockquote'].includes(node.type) ? `${inner}\n` : inner;
}

function assertDeskRequest(config, requestKey) {
  const desk = config?.desk?.projectKey;
  if (!desk || !new RegExp(`^${desk}-\\d+$`).test(String(requestKey || ''))) {
    throw new Error(`${requestKey} is not a request on this project's client desk.`);
  }
}

const portalRequestUrl = (base, config, requestKey) => `${base}/servicedesk/customer/portal/${config.desk.portalId}/${requestKey}`;

const proposalSummary = (p) =>
  p && {
    id: p.id,
    number: p.number,
    status: p.status,
    sentAt: p.sentAt,
    decidedAt: p.decidedAt || null,
    chosenOptionId: p.chosenOptionId || null,
    voidReason: p.voidReason || null,
    request: p.request,
    optionCount: p.options.length,
  };

// The inbox: open requests on the client desk, newest first, with where each one stands.
export async function listRequests(config) {
  if (!config?.desk?.projectKey) return [];
  const page = await jira.app(route`/rest/api/3/search/jql`, {
    method: 'POST',
    body: { jql: `project = "${config.desk.projectKey}" ORDER BY created DESC`, fields: REQUEST_FIELDS, maxResults: 50 },
  });
  return Promise.all(
    (page.issues || []).map(async (i) => ({
      key: i.key,
      summary: i.fields.summary,
      reporter: i.fields.reporter ? { displayName: i.fields.reporter.displayName, avatar: i.fields.reporter.avatarUrls?.['24x24'] } : null,
      created: i.fields.created,
      status: i.fields.status?.name,
      statusCategory: i.fields.status?.statusCategory?.key,
      proposal: proposalSummary(await getCurrentProposal(i.key)),
    })),
  );
}

export async function getRequest(config, requestKey) {
  assertDeskRequest(config, requestKey);
  const fieldList = REQUEST_FIELDS.join(',');
  const issue = await jira.app(route`/rest/api/3/issue/${requestKey}?fields=${fieldList}`);
  const [draft, proposal, base, deal] = await Promise.all([getDraft(requestKey), getCurrentProposal(requestKey), siteUrl(), getDealForRequest(requestKey)]);
  return {
    key: issue.key,
    summary: issue.fields.summary,
    description: adfToText(issue.fields.description).trim(),
    reporter: issue.fields.reporter ? { displayName: issue.fields.reporter.displayName, avatar: issue.fields.reporter.avatarUrls?.['48x48'] } : null,
    created: issue.fields.created,
    status: issue.fields.status?.name,
    draft: draft || null,
    proposal: proposal ? { ...proposalSummary(proposal), options: proposal.options, clientOptions: proposal.clientOptions } : null,
    deal: dealSummary(deal),
    portalUrl: portalRequestUrl(base, config, requestKey),
    approvers: config.approvers || [],
  };
}

// Remember what the PM confirmed, so the board reopens where they left off.
export const rememberDraft = (requestKey, { summary, estimateH }) => saveDraft(requestKey, { summary, estimateH: Number(estimateH) });

// The Approvers field drives the native JSM approval. Its id differs per site, so look it up once by name and type.
export async function approversFieldId() {
  const cached = await getMeta('approvers-field');
  if (cached) return cached;
  const fields = await jira.app(route`/rest/api/3/field`);
  const f = fields.find((x) => x.name === 'Approvers' && String(x.schema?.custom || '').endsWith(':multiuserpicker'));
  if (!f) throw new Error('This site has no Approvers field. Jira Service Management approvals are needed.');
  await saveMeta('approvers-field', f.id);
  return f.id;
}

// Send to client: recompute the options on the server (the browser is never trusted for numbers), save the proposal
// with the plan hash (F6), put the client approver on the native approval, and tell the client in a public comment.
export async function sendProposal({ config, requestKey, summary, estimateH, accountId }) {
  assertDeskRequest(config, requestKey);
  if (!config.approvers?.length) throw new Error('Add the client approver in Handshake setup first.');

  const trades = await tradesForProject({ projectKey: config.projectKey, summary, estimateH });
  const previous = await getCurrentProposal(requestKey);
  if (previous?.status === 'approved') throw new Error('The client already approved an option for this request.');

  const now = new Date().toISOString();
  const proposal = {
    id: `p${Date.now().toString(36)}`,
    number: (previous?.number || 0) + 1,
    projectKey: config.projectKey,
    requestKey,
    request: trades.request,
    planHash: trades.planHash,
    planItems: trades.planItems,
    baselineVersion: trades.baseline.version,
    price: config.price,
    options: trades.options,
    clientOptions: clientOptions(trades.options, { price: config.price }),
    approverIds: config.approvers.map((a) => a.accountId),
    status: 'sent',
    sentBy: accountId,
    sentAt: now,
  };

  // The approver joins the request as a participant, so they get the email and can open it, but is not put on the
  // native approval yet: JSM would show its own Approve button, which approves without choosing an option.
  // Their tap in the Handshake panel adds them to the approval and records it in one step (client.js).
  const fieldId = await approversFieldId();
  await jira.app(route`/rest/api/3/issue/${requestKey}`, { method: 'PUT', body: { fields: { [fieldId]: [] } } });
  await jira.app(route`/rest/servicedeskapi/request/${requestKey}/participant`, { method: 'POST', body: { accountIds: proposal.approverIds } });

  const who = config.approvers.map((a) => a.displayName).join(' or ');
  const intro = previous ? 'We have updated your options' : `We have prepared ${proposal.options.length} options`;
  const commentText = `${intro} for "${proposal.request.summary}". ${who} can open this request to compare them and approve one.`;
  await jira.app(route`/rest/servicedeskapi/request/${requestKey}/comment`, { method: 'POST', body: { public: true, body: commentText } });

  if (previous && previous.status === 'sent') {
    await saveProposal({ ...previous, status: 'superseded', decidedAt: now }, { current: false });
  }
  await saveProposal(proposal);
  await rememberDraft(requestKey, proposal.request);
  return {
    proposal: proposalSummary(proposal),
    portalUrl: portalRequestUrl(await siteUrl(), config, requestKey),
    // Exactly what reached the client, so nobody (Scope Broker included) has to describe it from memory.
    clientSees: { comment: commentText, options: proposal.clientOptions.map((c) => ({ title: c.title, detail: c.detail, price: c.priceLine })) },
  };
}

export async function proposalStatus(config, requestKey) {
  assertDeskRequest(config, requestKey);
  const [proposal, deal] = await Promise.all([getCurrentProposal(requestKey), getDealForRequest(requestKey)]);
  return proposal && { ...proposalSummary(proposal), deal: dealSummary(deal) };
}

// The PM reviewed a held deal (for example the plan moved after the approval) and applies it anyway.
export async function applyAnyway(config, requestKey) {
  assertDeskRequest(config, requestKey);
  const deal = await getDealForRequest(requestKey);
  if (!deal || deal.status !== 'held') throw new Error('There is no held deal on this request.');
  await enqueueDeal({ requestKey, approvalId: deal.id, force: true, source: 'board' });
  return { queued: true };
}

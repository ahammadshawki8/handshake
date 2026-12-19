import { Queue } from '@forge/events';
import { jira, confluence, route } from './http';
import { getDeal, saveDeal, getCurrentProposal, saveProposal, appendLedger, configForRequest, getCurrentBaseline } from './store';
import { loadPlan } from './trades';
import { lockBaseline } from './scope';
import { planHash, LATER_PHASE } from './scope-model';
import { internalOptionFor, describePlanChanges } from './proposal-model';
import { usd, joinNames } from './solver';

// The deal executor (Plan.md F7). Runs once per approval (the approval id is the deal id), saves progress after
// every step so a retry continues where it stopped, and re-checks the plan before changing anything (F6).

const queue = new Queue({ key: 'handshake-deals' });
export const ADDED_LABEL = 'scope-added';
const CURRENT_PHASE = 'Phase 1';

export async function enqueueDeal({ requestKey, approvalId, force = false, source }) {
  await queue.push({ body: { requestKey, approvalId: String(approvalId), force, source } });
}

const now = () => new Date().toISOString();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const adf = (...paragraphs) => ({ type: 'doc', version: 1, content: paragraphs.filter(Boolean).map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })) });
const jiraDuration = (h) => {
  const whole = Math.floor(h);
  const minutes = Math.round((h - whole) * 60);
  return [whole ? `${whole}h` : '', minutes ? `${minutes}m` : ''].filter(Boolean).join(' ') || '0m';
};

async function comment(requestKey, body, isPublic) {
  await jira.app(route`/rest/servicedeskapi/request/${requestKey}/comment`, { method: 'POST', body: { public: isPublic, body } });
}

async function hold(deal, reason, message) {
  const held = { ...deal, status: 'held', holdReason: reason, heldAt: now() };
  await saveDeal(held);
  await comment(deal.requestKey, `Handshake held this deal and changed nothing. ${message}`, false);
  return held;
}

async function ensureVersion(project, name) {
  const versions = await jira.app(route`/rest/api/3/project/${project.key}/versions`);
  const found = versions.find((v) => v.name === name);
  if (found) return found.id;
  const created = await jira.app(route`/rest/api/3/version`, {
    method: 'POST',
    body: { name, projectId: Number(project.id), description: name === LATER_PHASE ? 'Later work, priced separately' : 'Agreed fixed-price scope' },
  });
  return created.id;
}

async function taskTypeId(projectKey) {
  const meta = await jira.app(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
  const types = (meta.issueTypes || meta.values || []).filter((t) => !t.subtask && (t.hierarchyLevel ?? 0) === 0);
  return (types.find((t) => t.name === 'Task') || types[0]).id;
}

// How the price was reached, in one line for the annex: "Listed at USD 360, agreed at USD 300 after 3 offers."
export function negotiated(proposal, option) {
  const offers = (proposal.offers || []).filter((o) => o.optionId === proposal.chosenOptionId);
  const listed = option.suggestedPrice;
  if (!offers.length && (listed === undefined || listed === option.price)) return null;
  const rounds = offers.length ? ` after ${offers.length} offer${offers.length === 1 ? '' : 's'}` : '';
  return `Suggested at ${usd(listed ?? option.price)}, agreed at ${usd(option.price)}${rounds}.`;
}

function annexBody({ config, proposal, option, client, approverName, request, task, contract }) {
  const moved = option.swapped.map((s) => `<li>${esc(s.summary)}</li>`).join('');
  return [
    `<p>Annex to <strong>${esc(contract.title)}</strong>, agreed in the client portal on ${esc(new Date(proposal.decidedAt || now()).toDateString())} by ${esc(approverName)}.</p>`,
    '<h2>The request</h2>',
    `<p>${esc(request.summary)} (${esc(proposal.requestKey)}), raised by ${esc(request.reporter || 'the client')}.</p>`,
    '<h2>What was agreed</h2>',
    `<p><strong>${esc(client.title)}</strong>. ${esc(client.detail)}</p>`,
    '<table><tbody>',
    `<tr><th>Added</th><td>${esc(proposal.request.summary)}${option.kind === 'defer' ? ' (planned for phase 2)' : ''}</td></tr>`,
    option.swapped.length ? `<tr><th>Moved to phase 2</th><td><ul>${moved}</ul></td></tr>` : '',
    `<tr><th>Price</th><td>${esc(usd(config.price))} before, ${esc(usd(config.price + option.price))} after</td></tr>`,
    negotiated(proposal, option) ? `<tr><th>Negotiated</th><td>${esc(negotiated(proposal, option))}</td></tr>` : '',
    option.terms ? `<tr><th>Terms</th><td>${esc(option.terms)}</td></tr>` : '',
    '</tbody></table>',
    '<h2>Reference</h2>',
    `<p>Jira request ${esc(proposal.requestKey)}, proposal ${esc(proposal.number)}, approval ${esc(proposal.approvalId || '')}${task ? `, new work item ${esc(task)}` : ''}. Clause 4.4 of the contract makes this annex part of it.</p>`,
  ].join('');
}

// Close a client request in JSM: the first transition into a done status, preferring Resolve, Complete or Done.
export async function resolveRequest(requestKey) {
  const { transitions } = await jira.app(route`/rest/api/3/issue/${requestKey}/transitions`);
  const done = (transitions || []).filter((t) => t.to?.statusCategory?.key === 'done');
  const pick = done.find((t) => /resolve|complete|done/i.test(t.name)) || done.find((t) => !/cancel|decline|reject/i.test(t.name)) || done[0];
  if (pick) await jira.app(route`/rest/api/3/issue/${requestKey}/transitions`, { method: 'POST', body: { transition: { id: pick.id } } });
  return pick?.to?.name || null;
}

// Apply one approved deal. Safe to call any number of times for the same approval.
export async function applyDeal({ requestKey, approvalId, force = false }) {
  const config = await configForRequest(requestKey);
  if (!config) return { skipped: 'not a Handshake request' };

  let deal = (await getDeal(approvalId)) || { id: String(approvalId), approvalKey: String(approvalId), requestKey, projectKey: config.projectKey, status: 'pending', steps: {}, changes: [], createdAt: now() };
  if (deal.status === 'applied') return deal; // idempotent: a second event or retry changes nothing
  const save = async (patch) => {
    deal = { ...deal, ...patch, steps: { ...deal.steps, ...(patch.steps || {}) } };
    await saveDeal(deal);
  };

  // The choice is the decision. The trigger can fire the moment JSM records the approval, a beat before the
  // panel saves the proposal as approved, so a chosen proposal still marked "sent" counts as approved here.
  const proposal = await getCurrentProposal(requestKey);
  const decided = proposal && proposal.chosenOptionId && ['approved', 'sent'].includes(proposal.status);
  if (deal.status === 'held' && !force && !(deal.holdReason === 'no-choice' && decided)) return deal;
  if (!decided) {
    return hold(deal, 'no-choice', 'The request was approved in Jira without choosing an option in the Handshake panel. Ask the client to choose one, or send fresh options.');
  }
  const option = internalOptionFor(proposal, proposal.chosenOptionId);
  const client = proposal.clientOptions.find((c) => c.id === proposal.chosenOptionId);
  await save({ proposalId: proposal.id, kind: option.kind, status: 'pending', holdReason: null });

  // F6, last line of defence: the plan may have moved between the tap and now.
  const plan = await loadPlan(config.projectKey);
  if (!force && !Object.keys(deal.steps).length && planHash(plan.items, config) !== proposal.planHash) {
    const changes = describePlanChanges(proposal.planItems || [], plan.items);
    return hold(deal, 'stale', `The plan changed after the approval: ${changes.join('; ') || 'details unknown'}. Review it on the Trade Board and apply anyway, or send fresh options.`);
  }

  const project = await jira.app(route`/rest/api/3/project/${config.projectKey}`);
  const request = await jira.app(route`/rest/api/3/issue/${requestKey}?fields=summary,reporter`);

  if (!deal.steps.phase2) await save({ steps: { phase2: await ensureVersion(project, LATER_PHASE) } });
  const phase1 = (await jira.app(route`/rest/api/3/project/${config.projectKey}/versions`)).find((v) => v.name === CURRENT_PHASE);

  // 1. The new work item, estimated, in the current phase (or in phase 2 when deferred).
  if (!deal.steps.task) {
    const fixVersions = option.kind === 'defer' ? [{ id: deal.steps.phase2 }] : phase1 ? [{ id: phase1.id }] : [];
    const created = await jira.app(route`/rest/api/3/issue`, {
      method: 'POST',
      body: {
        fields: {
          project: { key: config.projectKey },
          issuetype: { id: await taskTypeId(config.projectKey) },
          summary: proposal.request.summary,
          labels: [ADDED_LABEL],
          timetracking: { originalEstimate: jiraDuration(proposal.request.estimateH) },
          fixVersions,
          description: adf(`Added by the change agreement for ${requestKey}: ${client.title}.`, client.priceLine),
        },
      },
    });
    await save({ steps: { task: created.key }, changes: [...deal.changes, { type: 'added', key: created.key, summary: proposal.request.summary, estimateH: proposal.request.estimateH, deferred: option.kind === 'defer' }] });
  }

  // 2. Link it to the client's request.
  if (!deal.steps.link) {
    await jira.app(route`/rest/api/3/issueLink`, { method: 'POST', body: { type: { name: 'Relates' }, inwardIssue: { key: requestKey }, outwardIssue: { key: deal.steps.task } } });
    await save({ steps: { link: true } });
  }

  // 3. Swapped tasks move to phase 2, each with a comment that says why.
  const moved = deal.steps.moved || [];
  for (const s of option.swapped) {
    if (moved.includes(s.key)) continue;
    await jira.app(route`/rest/api/3/issue/${s.key}`, { method: 'PUT', body: { fields: { fixVersions: [{ id: deal.steps.phase2 }] } } });
    await jira.app(route`/rest/api/3/issue/${s.key}/comment`, {
      method: 'POST',
      body: { body: adf(`Moved to ${LATER_PHASE} by the change agreement for ${requestKey}, in exchange for ${proposal.request.summary} (${deal.steps.task}).`) },
    });
    moved.push(s.key);
    await save({ steps: { moved: [...moved] }, changes: [...deal.changes, { type: 'moved', key: s.key, summary: s.summary, estimateH: s.estimateH }] });
  }

  // 4. The contract annex in Confluence, under the linked contract page (Plan.md section 15: a comment when there is none).
  if (deal.steps.annex === undefined) {
    let annex = null;
    if (config.contract?.pageId) {
      const parent = await confluence.app(route`/wiki/api/v2/pages/${config.contract.pageId}`);
      const approverName = (config.approvers || []).find((a) => a.accountId === proposal.chosenBy)?.displayName || 'the client approver';
      const page = await confluence.app(route`/wiki/api/v2/pages`, {
        method: 'POST',
        body: {
          spaceId: parent.spaceId,
          parentId: String(parent.id),
          status: 'current',
          title: `Change agreement ${requestKey}: ${proposal.request.summary}`,
          body: {
            representation: 'storage',
            value: annexBody({ config, proposal: { ...proposal, approvalId }, option, client, approverName, request: { summary: request.fields.summary, reporter: request.fields.reporter?.displayName }, task: deal.steps.task, contract: config.contract }),
          },
        },
      });
      annex = { pageId: String(page.id), url: `${page._links?.base || parent._links?.base || ''}${page._links?.webui || ''}`, title: page.title };
    }
    await save({ steps: { annex }, annex });
  }

  // 5. The ledger (append-only) and a new locked baseline, so the next request is measured against the agreed plan.
  if (!deal.steps.ledger) {
    await appendLedger({
      at: now(),
      dealId: deal.id,
      projectKey: config.projectKey,
      requestKey,
      kind: option.kind,
      title: option.title,
      clientTitle: client.title,
      addedH: proposal.request.estimateH,
      releasedH: option.releasedH,
      paidH: option.payH,
      paidUSD: option.price,
      suggestedUSD: option.kind === 'defer' ? 0 : option.suggestedPrice ?? option.price,
      offers: (proposal.offers || []).filter((o) => o.optionId === proposal.chosenOptionId).length,
      terms: option.terms || null,
      recoveredUSD: option.kind === 'defer' ? 0 : proposal.request.estimateH * config.rate,
      swapped: option.swapped.map((s) => s.key),
      addedKey: deal.steps.task,
      requestSummary: proposal.request.summary,
      proposalNumber: proposal.number,
      approverId: proposal.chosenBy,
      approverName: (config.approvers || []).find((x) => x.accountId === proposal.chosenBy)?.displayName || null,
      annexUrl: deal.annex?.url || null,
    });
    await save({ steps: { ledger: true } });
  }
  if (!deal.steps.baseline) {
    const previous = await getCurrentBaseline(config.projectKey);
    const onlyKeys = previous ? [...previous.items.map((i) => i.key), deal.steps.task] : null;
    const b = await lockBaseline(config, { lockedBy: `deal ${requestKey}`, onlyKeys });
    await save({ steps: { baseline: b.version } });
  }

  // 6. Tell the client, with the annex.
  if (!deal.steps.notified) {
    const what =
      option.kind === 'defer'
        ? `${proposal.request.summary} is planned for phase 2.`
        : `${proposal.request.summary} is in the plan${option.swapped.length ? `, and ${joinNames(option.swapped.map((s) => s.summary))} moved to phase 2` : ''}.`;
    await comment(requestKey, `Done. ${what} ${client.priceLine}${deal.annex?.url ? ` Your change agreement: ${deal.annex.url}` : ''}`, true);
    await save({ steps: { notified: true } });
  }

  if (!deal.steps.resolved) {
    await save({ steps: { resolved: (await resolveRequest(requestKey).catch(() => null)) || 'open' } });
  }

  await save({ status: 'applied', appliedAt: now() });
  const latest = (await getCurrentProposal(requestKey)) || proposal;
  await saveProposal({ ...latest, status: 'approved', approvalId: latest.approvalId || deal.id, applied: true, dealId: deal.id });
  return deal;
}

// What the Trade Board shows about a request's deal.
export const dealSummary = (deal) =>
  deal && {
    id: deal.id,
    status: deal.status,
    kind: deal.kind,
    holdReason: deal.holdReason || null,
    changes: deal.changes || [],
    annex: deal.annex || null,
    baselineVersion: deal.steps?.baseline || null,
    appliedAt: deal.appliedAt || null,
  };

// Goodwill exception (Plan.md F11): the agency decides to do the work at no charge, with a reason. No client approval
// is needed (the client only gains), so this applies at once. It is recorded in the ledger as money given away.
export async function applyGoodwill({ config, requestKey, summary, estimateH, reason, accountId }) {
  const why = String(reason || '').trim();
  if (why.length < 5) throw new Error('Give a reason for the goodwill, so the ledger explains it.');
  const h = Number(estimateH);
  if (!(h > 0)) throw new Error('Enter the estimate first.');
  const id = `goodwill-${requestKey}`;
  let deal = await getDeal(id);
  if (deal?.status === 'applied') return deal;
  const current = await getCurrentProposal(requestKey);
  if (current?.status === 'approved') throw new Error('The client already approved an option for this request.');
  deal = deal || { id, approvalKey: id, requestKey, projectKey: config.projectKey, kind: 'goodwill', status: 'pending', steps: {}, changes: [], createdAt: now() };
  const save = async (patch) => {
    deal = { ...deal, ...patch, steps: { ...deal.steps, ...(patch.steps || {}) } };
    await saveDeal(deal);
  };
  const name = String(summary || '').trim().slice(0, 200);

  if (!deal.steps.task) {
    const versions = await jira.app(route`/rest/api/3/project/${config.projectKey}/versions`);
    const phase1 = versions.find((v) => v.name === CURRENT_PHASE);
    const created = await jira.app(route`/rest/api/3/issue`, {
      method: 'POST',
      body: {
        fields: {
          project: { key: config.projectKey },
          issuetype: { id: await taskTypeId(config.projectKey) },
          summary: name,
          labels: [ADDED_LABEL, 'goodwill'],
          timetracking: { originalEstimate: jiraDuration(h) },
          fixVersions: phase1 ? [{ id: phase1.id }] : [],
          description: adf(`Added as goodwill for ${requestKey}, at no charge to the client.`, `Reason: ${why}`),
        },
      },
    });
    await save({ steps: { task: created.key }, changes: [{ type: 'added', key: created.key, summary: name, estimateH: h, goodwill: true }] });
  }
  if (!deal.steps.link) {
    await jira.app(route`/rest/api/3/issueLink`, { method: 'POST', body: { type: { name: 'Relates' }, inwardIssue: { key: requestKey }, outwardIssue: { key: deal.steps.task } } });
    await save({ steps: { link: true } });
  }
  if (!deal.steps.ledger) {
    await appendLedger({
      at: now(), dealId: id, projectKey: config.projectKey, requestKey, kind: 'goodwill', title: `Goodwill: ${name}`, clientTitle: 'Added at no charge',
      addedH: h, releasedH: 0, paidH: 0, paidUSD: 0, recoveredUSD: 0, absorbedUSD: h * config.rate, reason: why,
      swapped: [], addedKey: deal.steps.task, requestSummary: name, approverId: accountId, approverName: null, annexUrl: null,
    });
    await save({ steps: { ledger: true } });
  }
  if (!deal.steps.baseline) {
    const previous = await getCurrentBaseline(config.projectKey);
    const b = await lockBaseline(config, { lockedBy: `goodwill ${requestKey}`, onlyKeys: previous ? [...previous.items.map((i) => i.key), deal.steps.task] : null });
    await save({ steps: { baseline: b.version } });
  }
  if (!deal.steps.notified) {
    await comment(requestKey, `Good news: we will add "${name}" at no extra cost. Your price stays ${usd(config.price)}.`, true);
    await comment(requestKey, `Goodwill recorded in the Handshake ledger: ${h} h (${usd(h * config.rate)}) absorbed. Reason: ${why}`, false);
    await save({ steps: { notified: true } });
  }
  if (current?.status === 'sent') await saveProposal({ ...current, status: 'superseded', decidedAt: now(), supersededBy: 'goodwill' });
  if (!deal.steps.resolved) await save({ steps: { resolved: (await resolveRequest(requestKey).catch(() => null)) || 'open' } });
  await save({ status: 'applied', appliedAt: now() });
  return deal;
}

// Ledger totals for one project (Plan.md F11). "Covered" is extra work the client pays for or trades for: before
// Handshake, this was the unpaid work. Goodwill is the work the agency chose to give away, with its reasons.
const negotiatedOff = (e) => (e.kind === 'goodwill' || !(Number(e.suggestedUSD) > 0) ? 0 : Math.max(0, Number(e.suggestedUSD) - Number(e.paidUSD || 0)));

export function ledgerTotals(entries, config) {
  const sum = (f) => entries.reduce((s, e) => s + (Number(f(e)) || 0), 0);
  const agreed = entries.filter((e) => e.kind !== 'goodwill');
  return {
    deals: agreed.length,
    goodwillCount: entries.length - agreed.length,
    // A price agreed below Handshake's suggestion leaves part of the work unpaid: that part is not "covered".
    coveredUSD: sum((e) => (e.kind === 'goodwill' || e.kind === 'defer' ? 0 : e.addedH * config.rate - negotiatedOff(e))),
    negotiatedOffUSD: sum(negotiatedOff),
    paidUSD: sum((e) => e.paidUSD),
    tradedH: sum((e) => e.releasedH),
    deferredH: sum((e) => (e.kind === 'defer' ? e.addedH : 0)),
    goodwillUSD: sum((e) => e.absorbedUSD),
    currentPriceUSD: config.price + sum((e) => e.paidUSD),
    originalPriceUSD: config.price,
  };
}

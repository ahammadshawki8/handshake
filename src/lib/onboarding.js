import { jira, confluence, route, EXPERIMENTAL, ApiError } from './http';
import { getConfig, updateConfig } from './store';
import { OPTIONAL_LABEL } from './scope-model';

// The real product's setup (Plan.md F1, "Use with my project"). The sample data runs these same steps.

export const REQUEST_TYPE_NAME = 'Ask for a change';
const ITSM_TEMPLATE = 'com.atlassian.servicedesk:itil-v2-service-desk-project';
const APPROVAL_ISSUE_TYPE = /service request with approvals/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function siteUrl() {
  const info = await jira.app(route`/rest/api/3/serverInfo`);
  return info.baseUrl;
}

// Projects an agency could connect: software and business projects only.
export async function listProjects() {
  const page = await jira.user(route`/rest/api/3/project/search?typeKey=software,business&maxResults=100&orderBy=name`);
  return (page.values || []).map((p) => ({ key: p.key, id: p.id, name: p.name, type: p.projectTypeKey, avatar: p.avatarUrls?.['24x24'] }));
}

// Step "connect": the deal terms for one project.
export async function connectProject({ projectKey, price, rate, sample = false }) {
  if (!(price > 0) || !(rate > 0)) throw new Error('Fixed price and hourly rate must both be above zero.');
  const p = await jira.user(route`/rest/api/3/project/${projectKey}`);
  const existing = await getConfig(projectKey);
  return updateConfig(
    projectKey,
    {
      projectKey: p.key,
      projectId: p.id,
      projectName: p.name,
      price: Number(price),
      rate: Number(rate),
      currency: 'USD',
      optionalLabel: existing?.optionalLabel || OPTIONAL_LABEL,
      sample: existing?.sample || sample,
    },
    'connect',
  );
}

// ---- Client requests desk ----

async function projectExists(key) {
  const { status } = await jira.userRaw(route`/rest/api/3/project/${key}`, { allow: [404] });
  return status !== 404;
}

// A free project key based on a stem, for example NWBCR, NWBCR2, NWBCR3.
export async function freeProjectKey(stem) {
  const base = stem.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^[^A-Z]+/, '').slice(0, 8) || 'HS';
  for (let i = 1; i < 30; i += 1) {
    const key = i === 1 ? base : `${base}${i}`;
    if (!(await projectExists(key))) return key;
  }
  throw new Error(`No free project key starting with ${base}.`);
}

async function serviceDeskFor(projectKey) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const { status, data } = await jira.userRaw(route`/rest/servicedeskapi/servicedesk/projectKey:${projectKey}`, { allow: [404] });
    if (status !== 404) return data;
    await sleep(1000);
  }
  throw new Error(`The service project ${projectKey} was created, but its desk is not ready yet. Run this step again.`);
}

// Desks the agency already has, with whether they can carry a native approval.
export async function listDesks() {
  const page = await jira.user(route`/rest/servicedeskapi/servicedesk?limit=100`);
  const desks = page.values || [];
  return Promise.all(
    desks.map(async (d) => {
      const p = await jira.user(route`/rest/api/3/project/${d.projectKey}`);
      const approvalType = (p.issueTypes || []).find((t) => APPROVAL_ISSUE_TYPE.test(t.name));
      return { id: d.id, projectKey: d.projectKey, projectId: d.projectId, name: d.projectName, supportsApproval: Boolean(approvalType) };
    }),
  );
}

// Step "desk": create a client requests desk for the project, using the IT service management
// template because it ships the native approval workflow (Plan.md section 9, JSM approvals).
export async function createDesk({ projectKey, leadAccountId, name, keyStem }) {
  const config = await getConfig(projectKey);
  if (!config) throw new Error('Connect the project first.');
  if (config.desk?.projectKey && (await projectExists(config.desk.projectKey))) return config;

  const deskKey = await freeProjectKey(keyStem || `${projectKey}CR`);
  const created = await jira.user(route`/rest/api/3/project`, {
    method: 'POST',
    body: {
      key: deskKey,
      name: (name || `${config.projectName} client requests`).slice(0, 80),
      projectTypeKey: 'service_desk',
      projectTemplateKey: ITSM_TEMPLATE,
      leadAccountId,
      assigneeType: 'UNASSIGNED',
    },
  });
  const desk = await serviceDeskFor(deskKey);
  return updateConfig(projectKey, { desk: { id: desk.id, projectKey: deskKey, projectId: String(created.id), createdByHandshake: true } }, 'desk');
}

// Step "desk" (alternative): use a desk the agency already has.
export async function useExistingDesk({ projectKey, deskId }) {
  const desks = await listDesks();
  const desk = desks.find((d) => d.id === String(deskId));
  if (!desk) throw new Error('That desk was not found.');
  if (!desk.supportsApproval) {
    throw new Error('That desk has no "Service request with approvals" work type, so clients cannot approve there. Create a new desk instead.');
  }
  return updateConfig(projectKey, { desk: { id: desk.id, projectKey: desk.projectKey, projectId: desk.projectId, createdByHandshake: false } }, 'desk');
}

// Step "requestType": the "Ask for a change" request type on the approval workflow.
// On desks Handshake created, the template's IT request types are removed so the portal only shows client work.
export async function ensureRequestType({ projectKey }) {
  const config = await getConfig(projectKey);
  if (!config?.desk) throw new Error('Set up the client requests desk first.');
  const { desk } = config;

  const p = await jira.user(route`/rest/api/3/project/${desk.projectKey}`);
  const approvalType = (p.issueTypes || []).find((t) => APPROVAL_ISSUE_TYPE.test(t.name));
  if (!approvalType) throw new Error(`Desk ${desk.projectKey} has no "Service request with approvals" work type.`);

  const types = (await jira.user(route`/rest/servicedeskapi/servicedesk/${desk.id}/requesttype?limit=100`, { headers: EXPERIMENTAL })).values || [];
  let ours = types.find((t) => t.name === REQUEST_TYPE_NAME);
  if (!ours) {
    ours = await jira.user(route`/rest/servicedeskapi/servicedesk/${desk.id}/requesttype`, {
      method: 'POST',
      headers: EXPERIMENTAL,
      body: {
        issueTypeId: approvalType.id,
        name: REQUEST_TYPE_NAME,
        description: 'Ask your agency for something new or different in your project.',
        helpText: 'Describe what you would like in plain words. Your agency will reply with fair options.',
      },
    });
  }

  if (desk.createdByHandshake) {
    const others = types.filter((t) => t.id !== ours.id && t.name !== REQUEST_TYPE_NAME);
    await Promise.all(
      others.map((t) =>
        jira.userRaw(route`/rest/servicedeskapi/servicedesk/${desk.id}/requesttype/${t.id}`, { method: 'DELETE', headers: EXPERIMENTAL, allow: [400, 404, 409] }),
      ),
    );
  }

  const base = await siteUrl();
  return updateConfig(
    projectKey,
    {
      desk: {
        ...desk,
        requestTypeId: String(ours.id),
        portalId: String(ours.portalId || desk.id),
        portalUrl: `${base}/servicedesk/customer/portal/${ours.portalId || desk.id}`,
        requestTypesSettingsUrl: `${base}/jira/servicedesk/projects/${desk.projectKey}/settings/request-types`,
      },
    },
    'requestType',
  );
}

// ---- Client people ----

// Find or create a portal customer by email, then make sure they can use the desk.
export async function ensureCustomer({ deskId, email, displayName }) {
  const clean = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error(`"${email}" is not a valid email address.`);
  let accountId;
  const created = await jira.userRaw(route`/rest/servicedeskapi/customer`, {
    method: 'POST',
    body: { email: clean, displayName: displayName || clean },
    allow: [400, 409],
  });
  if (created.status < 300) {
    accountId = created.data.accountId;
  } else {
    const found = await jira.user(route`/rest/api/3/user/search?query=${clean}`);
    accountId = (found || []).find((u) => (u.emailAddress || '').toLowerCase() === clean)?.accountId || found?.[0]?.accountId;
    if (!accountId) throw new ApiError(created.status, created.data, `Find customer ${clean}`);
  }
  await jira.user(route`/rest/servicedeskapi/servicedesk/${deskId}/customer`, { method: 'POST', body: { accountIds: [accountId] } });
  return { accountId, displayName: displayName || clean, email: clean };
}

async function describeUser(accountId) {
  const u = await jira.user(route`/rest/api/3/user?accountId=${accountId}`);
  return { accountId, displayName: u.displayName, email: u.emailAddress || null, avatar: u.avatarUrls?.['24x24'] };
}

// Step "people": who asks (requesters) and who approves (the client approver).
// JSM never lets a reporter approve their own request, so the approver may not also be a requester.
export async function setClientPeople({ projectKey, approver, requesters = [], currentAccountId }) {
  const config = await getConfig(projectKey);
  if (!config?.desk) throw new Error('Set up the client requests desk first.');

  const approverPerson =
    approver?.mode === 'me'
      ? await describeUser(currentAccountId)
      : await ensureCustomer({ deskId: config.desk.id, email: approver?.email, displayName: approver?.name });

  const people = [];
  for (const r of requesters.filter((x) => x && x.email)) {
    people.push(await ensureCustomer({ deskId: config.desk.id, email: r.email, displayName: r.name }));
  }
  if (people.some((p) => p.accountId === approverPerson.accountId)) {
    throw new Error('The approver cannot also be a requester: Jira does not let anyone approve their own request.');
  }
  return updateConfig(projectKey, { approvers: [approverPerson], requesters: people }, 'people');
}

// ---- Contract page (optional) ----

export async function searchPages(query) {
  const cql = query ? `type = page AND title ~ "${String(query).replace(/"/g, '')}*" ORDER BY lastmodified DESC` : 'type = page ORDER BY lastmodified DESC';
  const res = await confluence.user(route`/wiki/rest/api/search?cql=${cql}&limit=10`);
  return (res.results || []).map((r) => ({ pageId: r.content?.id, title: r.content?.title || r.title, space: r.resultGlobalContainer?.title || '' }));
}

export async function linkContract({ projectKey, pageId }) {
  if (!pageId) return updateConfig(projectKey, { contract: null }, 'contract');
  const page = await confluence.user(route`/wiki/api/v2/pages/${pageId}`);
  const base = page._links?.base || '';
  return updateConfig(projectKey, { contract: { pageId: String(page.id), title: page.title, url: `${base}${page._links?.webui || ''}` } }, 'contract');
}

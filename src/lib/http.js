import api, { route } from '@forge/api';

export { route };

// An Atlassian REST call that came back with an error status.
export class ApiError extends Error {
  constructor(status, data, what) {
    const detail = typeof data === 'string' ? data : JSON.stringify(data);
    super(`${what} failed with ${status}: ${(detail || '').slice(0, 400)}`);
    this.status = status;
    this.data = data;
  }
}

// One request to Jira or Confluence, as the app or as the signed-in user.
// A missing user consent throws from the Forge runtime itself; we let it through on purpose,
// because an uncaught consent error makes Jira show the "Allow access" prompt.
async function call(actor, product, path, { method = 'GET', body, headers = {}, allow = [] } = {}) {
  // actor: 'app', 'user' (the signed-in user), or { accountId } for offline impersonation (scopes marked allowImpersonation).
  const client = actor === 'app' ? api.asApp() : actor?.accountId ? api.asUser(actor.accountId) : api.asUser();
  const send = product === 'confluence' ? client.requestConfluence.bind(client) : client.requestJira.bind(client);
  const res = await send(path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok && !allow.includes(res.status)) {
    throw new ApiError(res.status, data, `${method} ${path?.value || path}`);
  }
  return { status: res.status, data };
}

const product = (name) => ({
  user: async (path, opts) => (await call('user', name, path, opts)).data,
  app: async (path, opts) => (await call('app', name, path, opts)).data,
  // Same as above but also returns the status, for "exists?" checks with allow: [404].
  userRaw: (path, opts) => call('user', name, path, opts),
  appRaw: (path, opts) => call('app', name, path, opts),
  // Act as a named user without a consent prompt (offline impersonation). Only pass an accountId from the Forge context.
  as: (accountId) => async (path, opts) => (await call({ accountId }, name, path, opts)).data,
});

export const jira = product('jira');
export const confluence = product('confluence');

// Some service desk endpoints (request type create/delete) are still marked experimental.
export const EXPERIMENTAL = { 'X-ExperimentalApi': 'opt-in' };

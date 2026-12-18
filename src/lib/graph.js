import api from '@forge/api';
import { kvs } from '@forge/kvs';
import { jira, route } from './http';

// Teamwork Graph (Plan.md F9): who is affected by a trade. For each task that would move, ask the graph what it
// blocks, across every project, and who is assigned to that work. Graph calls run as the viewer (offline
// impersonation of context.accountId, scopes read:graph:issue:jira and read:graph:user:atlassian), so results
// respect what that person may see. If the graph is unavailable, fall back to Jira assignees (Plan.md section 15).

// The curated query. Only the BLOCKS kind is used: BLOCKED_BY and LINKED currently fail on the platform
// ("In evaluation not implemented yet"), and BLOCKS is the direction that matters for moving a task.
const DOWNSTREAM = `query handshake_downstream($id: ID!) {
  jiraWorkItemHierarchy(id: $id, kinds: [BLOCKS], first: 25) {
    edges { node { __typename ... on JiraWorkItem { id key summary status { name } assignee { __typename ... on AtlassianUser { accountId name } } } } }
  }
}`;

const workItemAri = (cloudId, issueId) => `ari:cloud:jira:${cloudId}:issue/${issueId}`;

// The Teamwork Graph preview answers this query only part of the time (on 19 Dec about 1 call in 4 returned
// "In evaluation not implemented yet"; every answer that came back was correct). So: retry, and keep the last
// good answer for a while to fall back on.
const ATTEMPTS = 8;
const CACHE_MS = 15 * 60 * 1000;
const cacheKey = (issueId) => `graph-down#${issueId}`;

async function downstreamOnce(accountId, cloudId, issueId) {
  const res = await api.asUser(accountId).requestTeamworkGraph(DOWNSTREAM, { id: workItemAri(cloudId, issueId) });
  const body = await res.json();
  if (body.errors?.length) throw new Error(body.errors[0].message);
  return (body.data?.jiraWorkItemHierarchy?.edges || [])
    .map((e) => e.node)
    .filter((n) => n?.__typename === 'JiraWorkItem')
    .map((n) => ({ key: n.key, summary: n.summary, status: n.status?.name || '', assignee: n.assignee?.accountId ? { accountId: n.assignee.accountId, displayName: n.assignee.name } : null }));
}

async function downstream(accountId, cloudId, issueId) {
  let lastError;
  for (let i = 0; i < ATTEMPTS; i += 1) {
    try {
      const found = await downstreamOnce(accountId, cloudId, issueId);
      await kvs.set(cacheKey(issueId), { at: Date.now(), found });
      return { found, source: 'teamwork-graph' };
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 200 + i * 100));
    }
  }
  const cached = await kvs.get(cacheKey(issueId));
  if (cached && Date.now() - cached.at < CACHE_MS) return { found: cached.found, source: 'teamwork-graph', cachedAt: cached.at };
  throw lastError;
}

// Jira avatars for the people found (the graph user has no picture field).
async function avatars(accountIds) {
  const out = {};
  await Promise.all(
    accountIds.map(async (id) => {
      try {
        const u = await jira.app(route`/rest/api/3/user?accountId=${id}`);
        out[id] = u.avatarUrls?.['24x24'] || null;
      } catch {
        out[id] = null;
      }
    }),
  );
  return out;
}

/**
 * People affected if these tasks move, per task.
 * @returns { source: 'teamwork-graph' | 'jira', byKey: { [key]: { owner, downstream: [{ key, summary, status, assignee }] } }, people: { [accountId]: { displayName, avatar } } }
 */
export async function affectedBy({ items, keys, accountId, cloudId }) {
  const byKey = Object.fromEntries(items.map((i) => [i.key, i]));
  const wanted = [...new Set(keys)].filter((k) => byKey[k]);
  const result = {};
  let graphError = null;
  await Promise.all(
    wanted.map(async (k) => {
      let down = [];
      let src = 'jira';
      if (cloudId && byKey[k].id) {
        try {
          const r = await downstream(accountId, cloudId, byKey[k].id);
          down = r.found;
          src = r.source;
        } catch (e) {
          graphError = e.message;
        }
      }
      result[k] = { owner: byKey[k].assignee || null, downstream: down, source: src };
    }),
  );
  const fromGraph = Object.values(result).filter((r) => r.source === 'teamwork-graph').length;
  const source = fromGraph === 0 ? 'jira' : fromGraph === wanted.length ? 'teamwork-graph' : 'partly-teamwork-graph';
  const ids = new Set();
  for (const r of Object.values(result)) {
    if (r.owner) ids.add(r.owner.accountId);
    for (const d of r.downstream) if (d.assignee) ids.add(d.assignee.accountId);
  }
  const pics = await avatars([...ids]);
  const people = {};
  for (const r of Object.values(result)) {
    for (const p of [r.owner, ...r.downstream.map((d) => d.assignee)].filter(Boolean)) people[p.accountId] = { displayName: p.displayName, avatar: pics[p.accountId] || p.avatar || null };
  }
  return { source, graphError, byKey: result, people };
}

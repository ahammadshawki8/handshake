import { jira, route } from './http';
import { toItem, isPlanItem, planHash, scopeSummary, OPTIONAL_LABEL } from './scope-model';
import { getCurrentBaseline, saveBaseline, updateConfig } from './store';

const FIELDS = ['summary', 'status', 'timeoriginalestimate', 'labels', 'priority', 'issuelinks', 'assignee', 'issuetype', 'fixVersions'];

// Every plan item in a project, read live from Jira.
export async function readItems(projectKey, { actor = 'app', optionalLabel = OPTIONAL_LABEL } = {}) {
  const items = [];
  let nextPageToken;
  do {
    const page = await jira[actor](route`/rest/api/3/search/jql`, {
      method: 'POST',
      body: { jql: `project = "${projectKey}" ORDER BY rank ASC, created ASC`, fields: FIELDS, maxResults: 100, nextPageToken },
    });
    for (const issue of page.issues || []) if (isPlanItem(issue)) items.push(toItem(issue, optionalLabel));
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);
  return items;
}

// Mark or unmark items as optional, through the native label so PMs can also do it in Jira.
export async function setOptional(issueKeys, optional, optionalLabel = OPTIONAL_LABEL) {
  await Promise.all(
    issueKeys.map((key) =>
      jira.app(route`/rest/api/3/issue/${key}`, {
        method: 'PUT',
        body: { update: { labels: [optional ? { add: optionalLabel } : { remove: optionalLabel }] } },
      }),
    ),
  );
}

// F2: lock the approved scope as a new baseline version with its plan hash.
export async function lockBaseline(config, { actor = 'app', lockedBy = null } = {}) {
  const items = await readItems(config.projectKey, { actor, optionalLabel: config.optionalLabel });
  const summary = scopeSummary(items, config);
  if (summary.count === 0) throw new Error('This project has no work items to lock.');
  if (summary.missingEstimates.length) {
    throw new Error(`Add an original estimate to ${summary.missingEstimates.join(', ')} before locking the scope.`);
  }
  const previous = await getCurrentBaseline(config.projectKey);
  const baseline = {
    projectKey: config.projectKey,
    version: (previous?.version || 0) + 1,
    items,
    price: config.price,
    rate: config.rate,
    currency: config.currency,
    hash: planHash(items, config),
    lockedBy,
    createdAt: new Date().toISOString(),
  };
  await saveBaseline(baseline);
  await updateConfig(config.projectKey, { baselineVersion: baseline.version }, 'baseline');
  return baseline;
}

export { scopeSummary };

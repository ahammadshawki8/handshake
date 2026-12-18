import { createHash } from 'node:crypto';

// Pure helpers for the scope baseline (Plan.md F2). No Forge calls here, so Jest can test them.

export const OPTIONAL_LABEL = 'scope-optional';
export const BLOCKS_LINK = 'Blocks';
export const LATER_PHASE = 'Phase 2';

const hours = (seconds) => (typeof seconds === 'number' ? Math.round((seconds / 3600) * 100) / 100 : null);

// Work items the PM plans with: standard level only (no epics, no sub-tasks).
export const isPlanItem = (issue) => (issue.fields?.issuetype?.hierarchyLevel ?? 0) === 0;

// "X is blocked by Y" means X depends on Y. Jira stores it on X as an inward "Blocks" link to Y.
export function dependsOnOf(issue) {
  const links = issue.fields?.issuelinks || [];
  return links
    .filter((l) => l.type?.name === BLOCKS_LINK && l.inwardIssue)
    .map((l) => l.inwardIssue.key)
    .sort();
}

export function toItem(issue, optionalLabel = OPTIONAL_LABEL) {
  const f = issue.fields || {};
  return {
    key: issue.key,
    id: issue.id, // numeric issue id, for Teamwork Graph ARIs (not part of the plan hash)
    summary: f.summary || '',
    estimateH: hours(f.timeoriginalestimate),
    status: f.status?.name || '',
    statusCategory: f.status?.statusCategory?.key || 'new', // new | indeterminate | done
    optional: (f.labels || []).includes(optionalLabel),
    priority: f.priority?.name || null,
    dependsOn: dependsOnOf(issue),
    versions: (f.fixVersions || []).map((v) => v.name).sort(),
    assignee: f.assignee ? { accountId: f.assignee.accountId, displayName: f.assignee.displayName, avatar: f.assignee.avatarUrls?.['24x24'] } : null,
  };
}

// Plan hash: changes whenever anything a trade depends on changes
// (an item added or removed, an estimate, a status category, the optional flag, a dependency, its phase, price or rate).
// Summaries, assignees and priorities do not affect trades, so they are left out on purpose.
export function planHash(items, { price, rate }) {
  const canonical = {
    price: Number(price) || 0,
    rate: Number(rate) || 0,
    items: [...items]
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((i) => [i.key, i.estimateH, i.statusCategory, i.optional ? 1 : 0, [...i.dependsOn].sort(), [...(i.versions || [])].sort()]),
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

// Health of a project's scope, shown in Setup before the PM locks it.
export function scopeSummary(items, { price, rate }) {
  const estimated = items.filter((i) => i.estimateH !== null);
  const totalH = estimated.reduce((s, i) => s + i.estimateH, 0);
  const optionalH = items.filter((i) => i.optional && i.estimateH !== null).reduce((s, i) => s + i.estimateH, 0);
  return {
    count: items.length,
    missingEstimates: items.filter((i) => i.estimateH === null).map((i) => i.key),
    totalH,
    optionalH,
    optionalCount: items.filter((i) => i.optional).length,
    budgetH: rate > 0 ? Math.round((price / rate) * 100) / 100 : null,
  };
}

// An item moved to the later phase is no longer in the current fixed-price scope.
export const inCurrentScope = (item, laterPhase = LATER_PHASE) => !(item.versions || []).includes(laterPhase);

import { inCurrentScope, LATER_PHASE } from './scope-model';

// The trade solver (Plan.md F3, section 10). Deterministic and pure: the same plan and request always give
// the same options. No AI is involved; every hour and dollar comes from Jira estimates and the deal terms.

// How much the client values a task, from its Jira priority. Used to compare trades, never shown as a number.
export const PRIORITY_WEIGHT = { Highest: 8, High: 5, Medium: 3, Low: 1, Lowest: 0.5 };
const DEFAULT_WEIGHT = 3;
// One hour of mismatch between what is released and what is added weighs like one Low priority task.
const GAP_WEIGHT = 1;
// Above this many candidates, only the cheapest-to-lose ones are enumerated (2^16 subsets is still fast).
const MAX_ENUM = 16;
export const MAX_OPTIONS = 4;

const r2 = (n) => Math.round(n * 100) / 100;
// Natural issue key order: NWB-7 before NWB-13.
export const keyCmp = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const weightOf = (item) => PRIORITY_WEIGHT[item.priority] ?? DEFAULT_WEIGHT;
const sumH = (items) => r2(items.reduce((s, i) => s + (i.estimateH || 0), 0));
const sumW = (items) => r2(items.reduce((s, i) => s + weightOf(i), 0));

// Close enough to count as an even swap: 10% of the request, at least one hour.
export const toleranceFor = (estimateH) => Math.max(1, r2(estimateH * 0.1));

export const usd = (n) => `USD ${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

// key -> keys of in-scope items that depend on it directly.
export function dependentsIndex(items) {
  const index = Object.fromEntries(items.map((i) => [i.key, []]));
  for (const i of items) for (const d of i.dependsOn || []) if (index[d]) index[d].push(i.key);
  for (const k of Object.keys(index)) index[k].sort(keyCmp);
  return index;
}

// Everything that would have to leave together with `key`: the item and all its dependents, transitively.
// `parent` remembers how each one was reached, to explain the chain in plain words.
export function dependentClosure(key, dependents) {
  const order = [key];
  const parent = { [key]: null };
  for (let i = 0; i < order.length; i += 1) {
    for (const d of dependents[order[i]] || []) {
      if (!(d in parent)) {
        parent[d] = order[i];
        order.push(d);
      }
    }
  }
  return { keys: order, parent };
}

function chainText(blockerKey, parent, byKey) {
  // Walk from the blocking dependent back to the item: "Launch and QA depends on Online checkout, which depends on Payment form".
  const path = [];
  for (let k = blockerKey; k !== null; k = parent[k]) path.push(byKey[k]);
  const [first, ...rest] = path;
  return `${first.summary} depends on ${rest.map((p) => p.summary).join(', which depends on ')}`;
}

// Can this item be swapped out? If not, every reason, in the order a PM would want to hear them.
export function explainItem(items, key, { laterPhase = LATER_PHASE } = {}) {
  const scope = items.filter((i) => inCurrentScope(i, laterPhase));
  const byKey = Object.fromEntries(items.map((i) => [i.key, i]));
  const item = byKey[key];
  if (!item) return { key, swappable: false, closure: [], reasons: [{ code: 'not-found', text: `${key} is not part of this project.` }] };
  if (!inCurrentScope(item, laterPhase)) {
    return { key, summary: item.summary, swappable: false, closure: [], reasons: [{ code: 'later-phase', text: `${item.summary} is already planned for ${laterPhase}.` }] };
  }

  const reasons = [];
  if (!item.optional) reasons.push({ code: 'required', text: `${item.summary} is required by the contract.` });
  if (item.statusCategory === 'indeterminate') reasons.push({ code: 'started', text: `${item.summary} is already in progress.` });
  if (item.statusCategory === 'done') reasons.push({ code: 'done', text: `${item.summary} is already done.` });
  if (item.estimateH === null || item.estimateH === undefined) reasons.push({ code: 'no-estimate', text: `${item.summary} has no estimate.` });

  const { keys, parent } = dependentClosure(key, dependentsIndex(scope));
  const blockers = new Set();
  for (const k of keys.slice(1)) {
    const d = byKey[k];
    // A chain through a dependent that already blocks adds nothing: "Checkout depends on Payment form" says it.
    if (pathKeys(k, parent).slice(1).some((x) => blockers.has(x))) continue;
    if (!d.optional || d.statusCategory !== 'new' || d.estimateH === null || d.estimateH === undefined) blockers.add(k);
    const chain = chainText(k, parent, byKey);
    if (!d.optional) reasons.push({ code: 'dependent-required', text: `${chain}.`, chain: pathKeys(k, parent) });
    else if (d.statusCategory !== 'new') reasons.push({ code: 'dependent-started', text: `${chain}, and ${d.summary} has started.`, chain: pathKeys(k, parent) });
    else if (d.estimateH === null || d.estimateH === undefined) reasons.push({ code: 'no-estimate', text: `${chain}, and ${d.summary} has no estimate.`, chain: pathKeys(k, parent) });
  }
  return { key, summary: item.summary, swappable: reasons.length === 0, closure: keys, reasons };
}

function pathKeys(k, parent) {
  const out = [];
  for (let x = k; x !== null; x = parent[x]) out.push(x);
  return out;
}

const brief = (i) => ({ key: i.key, summary: i.summary, estimateH: i.estimateH, priority: i.priority, assignee: i.assignee || null });

// Every distinct set of tasks that could leave the scope together (each closed under dependents).
function enumerateSets(candidates, closureOf) {
  const pool = [...candidates]
    .sort((a, b) => weightOf(a) / (a.estimateH || 1) - weightOf(b) / (b.estimateH || 1) || keyCmp(a.key, b.key))
    .slice(0, MAX_ENUM);
  const seen = new Map();
  for (let mask = 1; mask < 1 << pool.length; mask += 1) {
    const keys = new Set();
    pool.forEach((c, i) => {
      if (mask & (1 << i)) for (const k of closureOf[c.key]) keys.add(k);
    });
    const sorted = [...keys].sort(keyCmp);
    const id = sorted.join('+');
    if (!seen.has(id)) seen.set(id, sorted);
  }
  return [...seen.values()];
}

// A set is closed when every member's dependents are also in it, so nothing left behind needs a removed task.
const isClosed = (keys, closureOf) => keys.every((k) => closureOf[k].every((d) => keys.includes(d)));

function makeOption(kind, { request, rate, swapped = [], payH = 0, laterPhase }) {
  const releasedH = sumH(swapped);
  const price = r2(payH * rate);
  const names = joinNames(swapped.map((i) => i.summary));
  const base = {
    kind,
    swapped: swapped.map(brief),
    addedH: request.estimateH,
    releasedH,
    payH: r2(payH),
    price,
    valueLost: sumW(swapped),
    gapH: r2(releasedH + payH - request.estimateH),
    laterPhase,
  };
  if (kind === 'pay') {
    return { ...base, id: 'pay', title: `Pay ${usd(price)}`, consequence: `${request.summary} is added. Everything else stays.` };
  }
  if (kind === 'defer') {
    return { ...base, id: 'defer', title: `Do it in ${laterPhase}`, consequence: `${request.summary} is planned for ${laterPhase}. Nothing changes now.` };
  }
  const id = `${kind}:${swapped.map((i) => i.key).join('+')}`;
  const move = `${names} ${swapped.length > 1 ? 'move' : 'moves'} to ${laterPhase}.`;
  if (kind === 'swap') {
    return { ...base, id, title: `Swap ${names}`, consequence: `${move} No change to the price.` };
  }
  return { ...base, id, title: `Swap ${names} and pay ${usd(price)}`, consequence: `${move} The rest is paid.` };
}

// Drop options that another option beats on both price and client value lost (Plan.md: Pareto-optimal only).
// Defer is never dropped: it costs nothing now but delays the request, which the other two numbers do not measure.
export function paretoFilter(options) {
  return options.filter((o) => {
    if (o.kind === 'defer') return true;
    return !options.some(
      (p) => p !== o && p.kind !== 'defer' && p.price <= o.price && p.valueLost <= o.valueLost && (p.price < o.price || p.valueLost < o.valueLost),
    );
  });
}

/**
 * Find fair options for a new request.
 * @param items   live plan items (scope-model toItem shape)
 * @param request { summary, estimateH } with the PM-confirmed estimate
 * @param rate    hourly rate in USD
 * @param maxPay  optional cap on what the client will pay now
 */
export function findTrades({ items, request, rate, maxPay = null, laterPhase = LATER_PHASE }) {
  if (!(request?.estimateH > 0)) throw new Error('The request needs an estimate above zero hours.');
  if (!(rate > 0)) throw new Error('The project needs an hourly rate.');
  const eR = r2(request.estimateH);
  const tol = toleranceFor(eR);
  const scope = items.filter((i) => inCurrentScope(i, laterPhase));
  const byKey = Object.fromEntries(scope.map((i) => [i.key, i]));

  const explained = scope.filter((i) => i.optional).map((i) => explainItem(items, i.key, { laterPhase }));
  const candidates = explained.filter((e) => e.swappable).map((e) => byKey[e.key]);
  const blocked = explained.filter((e) => !e.swappable);
  const closureOf = Object.fromEntries(explained.filter((e) => e.swappable).map((e) => [e.key, e.closure]));

  const sets = candidates.length ? enumerateSets(candidates, closureOf) : [];
  const scored = sets.map((keys) => {
    const set = keys.map((k) => byKey[k]);
    const h = sumH(set);
    return { keys, set, h, value: sumW(set), score: sumW(set) + Math.abs(h - eR) * GAP_WEIGHT };
  });
  const byScore = (a, b) => a.score - b.score || a.keys.length - b.keys.length || a.keys.join().localeCompare(b.keys.join());

  const swaps = scored.filter((s) => Math.abs(s.h - eR) <= tol).sort(byScore);
  const ctx = { request: { ...request, estimateH: eR }, rate, laterPhase };

  const options = [makeOption('pay', { ...ctx, payH: eR })];
  const best = swaps[0];
  if (best) options.push(makeOption('swap', { ...ctx, swapped: best.set }));

  // Mix: keep the least valued task of the best swap and pay for its hours ("keep the newsletter for USD 120").
  let mix = null;
  if (best && best.set.length > 1) {
    const keepable = best.set
      .filter((k) => isClosed(best.keys.filter((x) => x !== k.key), closureOf))
      .sort((a, b) => weightOf(a) - weightOf(b) || a.estimateH - b.estimateH || keyCmp(a.key, b.key));
    if (keepable[0]) {
      const rest = best.set.filter((i) => i !== keepable[0]);
      mix = makeOption('mix', { ...ctx, swapped: rest, payH: eR - sumH(rest) });
    }
  }
  // Otherwise, the partial swap that releases the most hours for the least value, paying the rest.
  if (!mix) {
    const partial = scored
      .filter((s) => s.h < eR - tol)
      .sort((a, b) => b.h - a.h || a.value - b.value || a.keys.join().localeCompare(b.keys.join()))[0];
    if (partial) mix = makeOption('mix', { ...ctx, swapped: partial.set, payH: eR - partial.h });
  }
  if (mix) options.push(mix);
  // Room left: a second, different swap.
  if (swaps[1] && options.length < MAX_OPTIONS - 1) options.push(makeOption('swap', { ...ctx, swapped: swaps[1].set }));
  options.push(makeOption('defer', ctx));

  let kept = paretoFilter(options);
  if (maxPay !== null && maxPay !== undefined) kept = kept.filter((o) => o.price <= maxPay);
  kept = kept.slice(0, MAX_OPTIONS);

  return {
    request: ctx.request,
    rate,
    tolerance: tol,
    scopeH: sumH(scope),
    candidates: candidates.map((c) => ({ ...brief(c), closure: closureOf[c.key] })),
    blocked: blocked.map((b) => ({ key: b.key, summary: b.summary, reasons: b.reasons })),
    options: kept,
  };
}

// The PM picks tasks by hand ("swap the Payment form"). Either a priced option or the reasons it cannot work.
export function evaluateSwap({ items, keys, request, rate, laterPhase = LATER_PHASE }) {
  const explanations = keys.map((k) => explainItem(items, k, { laterPhase }));
  const refused = explanations.filter((e) => !e.swappable);
  if (refused.length) return { ok: false, blocked: refused.map((b) => ({ key: b.key, summary: b.summary, reasons: b.reasons })) };

  const byKey = Object.fromEntries(items.map((i) => [i.key, i]));
  const all = [...new Set(explanations.flatMap((e) => e.closure))].sort(keyCmp);
  const set = all.map((k) => byKey[k]);
  const eR = r2(request.estimateH);
  const h = sumH(set);
  const ctx = { request: { ...request, estimateH: eR }, rate, laterPhase };
  const option = h >= eR - toleranceFor(eR) ? makeOption('swap', { ...ctx, swapped: set }) : makeOption('mix', { ...ctx, swapped: set, payH: eR - h });
  const pulledIn = all.filter((k) => !keys.includes(k));
  return { ok: true, option, pulledIn: pulledIn.map((k) => brief(byKey[k])) };
}

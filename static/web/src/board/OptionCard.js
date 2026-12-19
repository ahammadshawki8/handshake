import React from 'react';
import Lozenge from '@atlaskit/lozenge';
import Tooltip from '@atlaskit/tooltip';
import { usd, hrs } from '../format';

const KIND = {
  pay: { label: 'Client pays', appearance: 'moved' },
  swap: { label: 'No extra cost', appearance: 'success' },
  mix: { label: 'Swap and pay', appearance: 'moved' },
  defer: { label: 'Later', appearance: 'default' },
};

// One trade, as Mira sees it: what happens, what it costs, who is affected (Plan.md section 8: no walls of text).
// People affected if this option is taken (F9): the owners of the tasks that move, and, from Teamwork Graph,
// whoever owns work those tasks block, in any project.
export function affectedPeople(option, affected) {
  const out = new Map();
  for (const s of option.swapped) {
    const a = affected?.byKey?.[s.key];
    const owner = a?.owner || s.assignee;
    if (owner) out.set(owner.accountId, { ...owner, why: `${s.summary} moves to phase 2` });
    for (const d of a?.downstream || []) {
      if (d.assignee && !out.has(d.assignee.accountId)) out.set(d.assignee.accountId, { ...d.assignee, why: `${d.summary} (${d.key}) depends on ${s.summary}` });
    }
  }
  return [...out.values()].map((p) => ({ ...p, avatar: affected?.people?.[p.accountId]?.avatar || p.avatar || null }));
}

// The option's title at the price the agency set ("Pay USD 400", not the suggested "Pay USD 360").
export function titleAt(option, price) {
  const p = price === undefined || price === null || price === '' || Number.isNaN(Number(price)) ? option.price : Number(price);
  if (p === option.price) return option.title;
  const names = option.swapped.map((s) => s.summary);
  const list = names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  if (option.kind === 'pay') return p > 0 ? `Pay ${usd(p)}` : 'Add it at no charge';
  if (option.kind === 'defer') return option.title;
  return p > 0 ? `Swap ${list} and pay ${usd(p)}` : `Swap ${list}`;
}

export default function OptionCard({ option, selected, onSelect, disabled, affected, included, onInclude, price, addLabel = 'Left out' }) {
  const kind = KIND[option.kind] || KIND.defer;
  const people = affectedPeople(option, affected);
  const viaGraph = option.swapped.some((s) => affected?.byKey?.[s.key]?.source === 'teamwork-graph');
  const shown = price === undefined || price === null || price === '' || Number.isNaN(Number(price)) ? option.price : Number(price);
  const edited = shown !== option.price;
  return (
    <div className={`option ${selected ? 'on' : ''} ${onInclude && !included ? 'left-out' : ''} kind-${option.kind}`}>
      <button type="button" className="option-main" onClick={onSelect} aria-pressed={selected} disabled={disabled}>
        <span className="option-top">
          <Lozenge appearance={kind.appearance}>{kind.label}</Lozenge>
          <span className={`option-price ${shown > 0 ? 'money' : ''}`}>
            {shown > 0 ? `+ ${usd(shown)}` : 'Price unchanged'}
            {edited && <span className="option-was">suggested {usd(option.price)}</span>}
          </span>
        </span>
        <b className="option-title">{titleAt(option, price)}</b>
        <span className="option-line">{option.consequence}</span>
        {option.swapped.length > 0 && (
          <span className="option-meta">
            Releases {hrs(option.releasedH)}
            {option.gapH < 0 ? `, ${hrs(-option.gapH)} short` : option.gapH > 0 ? `, ${hrs(option.gapH)} extra` : ''}
          </span>
        )}
        {people.length > 0 && (
          <span className="option-people" aria-label="Who is affected">
            <span className="option-people-label">Affects</span>
            {people.map((p) => (
              <Tooltip content={`${p.displayName}: ${p.why}`} key={p.accountId}>
                {p.avatar ? <img src={p.avatar} alt={p.displayName} /> : <span className="initials">{p.displayName.slice(0, 1)}</span>}
              </Tooltip>
            ))}
            <span className="option-people-src">{viaGraph ? 'via Teamwork Graph' : 'via Jira'}</span>
          </span>
        )}
      </button>
      {onInclude && (
        <label className="option-include">
          <input type="checkbox" checked={Boolean(included)} onChange={(e) => onInclude(e.target.checked)} />
          <span>{included ? 'In your offer' : addLabel}</span>
        </label>
      )}
    </div>
  );
}

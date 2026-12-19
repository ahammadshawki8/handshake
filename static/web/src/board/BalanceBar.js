import React from 'react';
import { hrs, usd } from '../format';

// The balance bar (Plan.md section 8): scope added on the left pan, scope released and paid on the right.
// With no option chosen the beam tips under the unpaid work; every fair option brings it level.
export default function BalanceBar({ addedH = 0, addedLabel = 'New work', releasedH = 0, paidH = 0, paidUSD = 0, deferred = false }) {
  const right = releasedH + paidH;
  const left = deferred ? 0 : addedH;
  const heavier = Math.max(left, right, 1);
  const tilt = Math.max(-9, Math.min(9, ((right - left) / heavier) * 9)); // degrees; negative = left side down
  const level = Math.abs(left - right) < 0.01;
  const state = deferred ? 'Moved to phase 2, nothing changes now' : level ? 'Balanced: the added work is covered' : left > right ? `${hrs(left - right)} of new work is not covered yet` : `${hrs(right - left)} more released than added`;

  return (
    <figure className={`balance ${level ? 'level' : 'tipped'}`} aria-label={`Balance: ${state}`}>
      <svg viewBox="0 0 560 150" role="img" aria-hidden="true">
        <polygon points="280,92 262,140 298,140" className="bal-stand" />
        <g className="bal-beam" style={{ transform: `rotate(${tilt}deg)` }}>
          <rect x="60" y="86" width="440" height="6" rx="3" className="bal-bar" />
          <circle cx="280" cy="89" r="7" className="bal-pivot" />
          <g className="bal-pan-left">
            <line x1="100" y1="89" x2="100" y2="60" className="bal-string" />
            <rect x="30" y="20" width="140" height="40" rx="6" className={`bal-pan ${deferred ? 'empty' : 'added'}`} />
            <text x="100" y="35" textAnchor="middle" className="bal-k">{deferred ? 'Later' : 'Added'}</text>
            <text x="100" y="51" textAnchor="middle" className="bal-v">{deferred ? 'phase 2' : hrs(addedH)}</text>
          </g>
          <g className="bal-pan-right">
            <line x1="460" y1="89" x2="460" y2="60" className="bal-string" />
            <rect x="390" y="20" width="140" height="40" rx="6" className={`bal-pan right ${right > 0 ? 'filled' : ''}`} />
            {/* What the right pan is made of: one thin strip along its floor, green for hours released, orange for paid. */}
            {right > 0 && (
              <g className="bal-mix">
                <clipPath id="bal-pan-clip">
                  <rect x="390" y="20" width="140" height="40" rx="6" />
                </clipPath>
                <g clipPath="url(#bal-pan-clip)">
                  <rect x="390" y="55" width={(140 * releasedH) / right} height="5" className="bal-strip released" />
                  <rect x={390 + (140 * releasedH) / right} y="55" width={(140 * paidH) / right} height="5" className="bal-strip paid" />
                </g>
              </g>
            )}
            <text x="460" y="35" textAnchor="middle" className="bal-k">{releasedH > 0 && paidH > 0 ? 'Released + paid' : paidH > 0 ? 'Paid' : 'Released'}</text>
            <text x="460" y="51" textAnchor="middle" className="bal-v">{releasedH > 0 && paidH > 0 ? `${hrs(releasedH)} + ${usd(paidUSD)}` : paidH > 0 ? usd(paidUSD) : hrs(releasedH)}</text>
          </g>
        </g>
      </svg>
      <figcaption>
        <span className="bal-left-label">{addedLabel}</span>
        {releasedH > 0 && paidH > 0 && (
          <span className="bal-legend">
            <i className="released" aria-hidden="true" />Released <i className="paid" aria-hidden="true" />Paid
          </span>
        )}
        <span className={`bal-state ${level ? 'ok' : ''}`}>{state}</span>
      </figcaption>
    </figure>
  );
}

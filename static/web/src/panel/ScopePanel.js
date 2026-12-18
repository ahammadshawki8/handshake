import React, { useEffect, useState } from 'react';
import Lozenge from '@atlaskit/lozenge';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import { hrs } from '../format';
import { openNew } from '../links';

// Handshake scope (jira:issuePanel, Plan.md F13): where this task stands in the deal.
const STATE = {
  'in-scope': { label: 'In the agreed scope', appearance: 'success', line: 'Part of what the client agreed to.' },
  added: { label: 'Added by agreement', appearance: 'new', line: 'Added to the scope by a change agreement with the client.' },
  'added-later': { label: 'Agreed for phase 2', appearance: 'default', line: 'Agreed with the client and planned for phase 2.' },
  swapped: { label: 'Moved to phase 2', appearance: 'moved', line: 'Traded out of the current scope by a change agreement.' },
  later: { label: 'Phase 2', appearance: 'default', line: 'Planned for phase 2, outside the current fixed price.' },
  unplanned: { label: 'Not in the agreed scope', appearance: 'removed', line: 'Added after the scope was locked, without a change agreement. The client is not paying for this work yet.' },
};

const date = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function ScopePanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    call('panel.status')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="sp subtle">{error}</p>;
  if (!data) return <div className="sp center-small"><Spinner size="small" label="Loading scope" /></div>;
  if (!data.connected) return <p className="sp subtle">This project is not connected to Handshake.</p>;
  if (!data.planItem) return <p className="sp subtle">Handshake tracks standard work items. {data.issueType ? `${data.issueType} items are not part of the scope.` : ''}</p>;

  const s = STATE[data.state] || STATE['in-scope'];
  const { item, trade } = data;
  return (
    <div className="sp">
      <div className="sp-head">
        <Lozenge appearance={s.appearance} isBold>{s.label}</Lozenge>
        <span className="sp-ver">Scope v{data.baselineVersion}</span>
      </div>
      <p className="sp-line">{s.line}</p>

      <dl className="sp-facts">
        <div><dt>Estimate</dt><dd>{item.estimateH === null ? 'Missing' : hrs(item.estimateH)}</dd></div>
        <div><dt>Phase</dt><dd>{item.versions.join(', ') || 'None'}</dd></div>
        <div><dt>Contract</dt><dd>{item.optional ? 'Optional' : 'Required'}</dd></div>
      </dl>

      {trade && (
        <div className={`sp-trade ${trade.swappable ? 'ok' : ''}`}>
          <b>{trade.swappable ? 'Can be traded' : 'Cannot be traded'}</b>
          {trade.swappable ? (
            <span>
              Optional and not started, so it can be swapped for new work of similar size
              {trade.alsoMoves.length ? `, together with ${trade.alsoMoves.length} task${trade.alsoMoves.length > 1 ? 's' : ''} that depend on it` : ''}.
            </span>
          ) : (
            <ul>{trade.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          )}
        </div>
      )}

      {data.state === 'unplanned' && (
        <div className="sp-trade">
          <b>Not in the contract</b>
          <span>Agree it with the client through a change request on the Trade Board, or, if it belongs to the agreed scope, add it there and lock the scope again in Handshake setup.</span>
        </div>
      )}

      {data.history.length > 0 && (
        <div className="sp-history">
          <b>Change agreements</b>
          <ol>
            {data.history.map((h) => (
              <li key={h.at + h.role}>
                <span className="subtlest">{date(h.at)} · {h.requestKey}</span>
                <span>
                  {h.role === 'moved' ? 'Moved to phase 2' : h.role === 'added-later' ? 'Agreed for phase 2' : 'Added'}
                  {h.requestSummary && h.role === 'moved' ? ` in exchange for ${h.requestSummary}` : ''}. {h.approver ? `${h.approver} approved` : 'Approved'} "{h.agreed}".
                </span>
                {h.annexUrl && <a href={h.annexUrl} onClick={openNew(h.annexUrl)}>Change agreement</a>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

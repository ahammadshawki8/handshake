import React, { useEffect, useState } from 'react';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import { usd, hrs } from '../format';
import { openNew } from '../links';

// The deal ledger (Plan.md F11): every trade for this client, in one place. Stat tiles, then the record.
const KIND = {
  pay: { label: 'Paid', appearance: 'moved' },
  swap: { label: 'Swapped', appearance: 'success' },
  mix: { label: 'Swapped and paid', appearance: 'moved' },
  defer: { label: 'Phase 2', appearance: 'default' },
  goodwill: { label: 'Goodwill', appearance: 'removed' },
};
const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function Tile({ label, value, note }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <span className="tile-value">{value}</span>
      {note && <span className="tile-note">{note}</span>}
    </div>
  );
}

export default function Ledger() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    call('board.ledger')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <SectionMessage appearance="error">
        <p>{error}</p>
      </SectionMessage>
    );
  }
  if (!data) return <div className="center"><Spinner size="large" label="Loading the ledger" /></div>;

  const t = data.totals;
  return (
    <div className="ledger stack">
      <section className="ledger-hero" aria-label="Extra work covered">
        <span className="tile-label">Extra work paid for or traded</span>
        <span className="hero">{usd(t.coveredUSD)}</span>
        <span className="subtle">
          {t.deals === 0
            ? 'No change agreements yet. Every agreed change will be recorded here.'
            : `Across ${t.deals} change agreement${t.deals === 1 ? '' : 's'}. Without them, this work would have been unpaid.`}
          {t.negotiatedOffUSD > 0 ? ` ${usd(t.negotiatedOffUSD)} was given up in negotiation.` : ''}
        </span>
      </section>

      <div className="tiles" role="list">
        <Tile label="Paid by the client" value={usd(t.paidUSD)} note={`Price now ${usd(t.currentPriceUSD)}, was ${usd(t.originalPriceUSD)}`} />
        <Tile label="Hours traded" value={hrs(t.tradedH)} note="Optional work moved to phase 2" />
        <Tile label="Planned for phase 2" value={hrs(t.deferredH)} note="New requests deferred" />
        <Tile label="Given as goodwill" value={usd(t.goodwillUSD)} note={`${t.goodwillCount} exception${t.goodwillCount === 1 ? '' : 's'}, each with a reason`} />
      </div>

      {data.entries.length > 0 && (
        <div className="ledger-table-wrap">
          <table className="scope ledger-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Request</th>
                <th>Outcome</th>
                <th style={{ textAlign: 'right' }}>Added</th>
                <th style={{ textAlign: 'right' }}>Traded</th>
                <th style={{ textAlign: 'right' }}>Paid</th>
                <th>Approved by</th>
              </tr>
            </thead>
            <tbody>
              {data.entries.map((e) => {
                const k = KIND[e.kind] || KIND.defer;
                return (
                  <tr key={e.at + e.dealId}>
                    <td className="nowrap">{day(e.at)}</td>
                    <td>
                      <span className="key">{e.requestKey}</span> {e.requestSummary || ''}
                      {e.addedKey && <div className="chain">New work item {e.addedKey}</div>}
                    </td>
                    <td>
                      <Lozenge appearance={k.appearance}>{k.label}</Lozenge>
                      <div className="chain">{e.kind === 'goodwill' ? `Reason: ${e.reason}` : e.clientTitle}</div>
                      {e.kind !== 'goodwill' && e.suggestedUSD > 0 && e.suggestedUSD !== e.paidUSD && (
                        <div className="chain negotiated">
                          Negotiated from {usd(e.suggestedUSD)}
                          {e.offers ? ` in ${e.offers} offer${e.offers === 1 ? '' : 's'}` : ''}
                        </div>
                      )}
                      {e.terms && <div className="chain">Terms: {e.terms}</div>}
                      {e.annexUrl && (
                        <a className="small-link" href={e.annexUrl} onClick={openNew(e.annexUrl)}>
                          Change agreement
                        </a>
                      )}
                    </td>
                    <td className="num">{hrs(e.addedH)}</td>
                    <td className="num">{e.releasedH ? hrs(e.releasedH) : '-'}</td>
                    <td className="num">{e.paidUSD ? usd(e.paidUSD) : e.kind === 'goodwill' ? `${usd(e.absorbedUSD)} given` : '-'}</td>
                    <td>{e.kind === 'goodwill' ? 'Agency' : e.approverName || 'Client'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

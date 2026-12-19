import React, { useEffect, useState } from 'react';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import { usd, hrs } from '../format';
import { openNew, tradeBoardUrl } from '../links';
import BrandMark from '../BrandMark';

// Jira dashboard gadget: what Handshake recovered across every fixed-price project this viewer can see.
// One hero figure, then one row per project with what needs attention.
export default function ScopeHealth({ context }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    call('gadget.summary')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="gadget"><p className="cv-error" role="alert">{error}</p></div>;
  if (!data) return <div className="gadget center-small"><Spinner size="medium" label="Loading scope health" /></div>;

  const projects = data.projects || [];
  const covered = projects.reduce((n, p) => n + (p.totals.coveredUSD || 0), 0);
  const deals = projects.reduce((n, p) => n + (p.totals.deals || 0), 0);
  const waiting = projects.reduce((n, p) => n + p.waiting, 0);
  const needs = projects.reduce((n, p) => n + p.needsAction, 0);

  if (!projects.length) {
    return (
      <div className="gadget gadget-empty">
        <BrandMark size={32} label="" />
        <p>No fixed-price project is connected to Handshake yet. A Jira administrator can connect one in Handshake setup.</p>
      </div>
    );
  }

  return (
    <div className="gadget">
      <div className="gadget-hero">
        <span className="tile-label">Extra client work paid for or traded</span>
        <span className="gadget-figure">{usd(covered)}</span>
        <span className="subtle">
          {deals} change agreement{deals === 1 ? '' : 's'} across {projects.length} project{projects.length === 1 ? '' : 's'}.
          {needs + waiting === 0 ? ' Nothing is waiting.' : ` ${needs} need${needs === 1 ? 's' : ''} options, ${waiting} waiting on the client.`}
        </span>
      </div>
      <ul className="gadget-list">
        {projects.map((p) => (
          <li key={p.projectKey}>
            <div className="gadget-row-main">
              <b>{p.projectName}</b>
              <span className="note">
                {usd(p.totals.coveredUSD)} covered · {hrs(p.totals.tradedH)} traded · price {usd(p.totals.currentPriceUSD)}
              </span>
            </div>
            <div className="gadget-row-side">
              {p.needsAction > 0 && <span className="pill warn">{p.needsAction} to size</span>}
              {p.waiting > 0 && <span className="pill wait">{p.waiting} with client</span>}
              {p.needsAction + p.waiting === 0 && <span className="pill ok">Up to date</span>}
              <a className="small-link" href={tradeBoardUrl(context, p.projectKey)} onClick={openNew(tradeBoardUrl(context, p.projectKey))}>
                Trade Board
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

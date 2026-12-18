import React, { useCallback, useEffect, useState } from 'react';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import { usd, ago } from '../format';
import { openNew, setupUrl } from '../links';
import RequestView from './RequestView';
import Ledger from './Ledger';

const STATE = {
  sent: { label: 'Options sent', appearance: 'inprogress' },
  approved: { label: 'Agreed', appearance: 'success' },
  void: { label: 'Needs fresh options', appearance: 'moved' },
  declined: { label: 'Declined', appearance: 'removed' },
};

// The Trade Board (jira:projectPage, Plan.md F4): a calm deal room for the agency PM.
export default function TradeBoard({ context }) {
  const [board, setBoard] = useState(null);
  const [error, setError] = useState(null);
  const [active, setActive] = useState(null);
  const [showClosed, setShowClosed] = useState(false);
  const [tab, setTab] = useState('requests');

  const load = useCallback(async () => {
    try {
      const b = await call('board.overview');
      setBoard(b);
      setError(null);
      setActive((a) => (a && b.requests?.some((r) => r.key === a) ? a : b.requests?.find((r) => r.statusCategory !== 'done')?.key || b.requests?.[0]?.key || null));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <main className="page">
        <SectionMessage appearance="error" title="The Trade Board could not load">
          <p>{error}</p>
        </SectionMessage>
      </main>
    );
  }
  if (!board) {
    return (
      <div className="center">
        <Spinner size="large" label="Loading the Trade Board" />
      </div>
    );
  }

  if (!board.connected) {
    return (
      <main className="page">
        <h1 className="title">Trade Board</h1>
        <SectionMessage appearance="information" title="This project is not connected to Handshake yet">
          {board.isAdmin ? (
            <>
              <p>Connect it in Handshake setup: the fixed price, the optional tasks, the client desk and the approver.</p>
              <div className="links" style={{ marginTop: 8 }}>
                <a href={setupUrl(context)} onClick={openNew(setupUrl(context))}>
                  Open Handshake setup
                </a>
              </div>
            </>
          ) : (
            <p>Ask a Jira administrator to connect this project in Handshake setup.</p>
          )}
        </SectionMessage>
      </main>
    );
  }

  const open = board.requests.filter((r) => r.statusCategory !== 'done');
  const closed = board.requests.filter((r) => r.statusCategory === 'done');
  const item = (r) => (
    <button type="button" key={r.key} className={`inbox-item ${active === r.key ? 'on' : ''} ${r.statusCategory === 'done' ? 'closed' : ''}`} onClick={() => setActive(r.key)} aria-current={active === r.key}>
      <span className="inbox-summary">{r.summary}</span>
      <span className="inbox-meta">
        {r.key} · {r.reporter?.displayName || 'Client'} · {ago(r.created)}
        {r.statusCategory === 'done' ? ` · ${r.status}` : ''}
      </span>
      {r.proposal && STATE[r.proposal.status] && <Lozenge appearance={STATE[r.proposal.status].appearance}>{STATE[r.proposal.status].label}</Lozenge>}
    </button>
  );
  return (
    <main className="board">
      <header className="board-head spread">
        <div>
          <h1 className="title">Trade Board</h1>
          <p className="subtle">
            {board.projectName} · fixed price {usd(board.price)} · approver {board.approvers.map((a) => a.displayName).join(', ') || 'not set'}
          </p>
        </div>
        <div className="tabs" role="tablist" aria-label="Trade Board views">
          {[['requests', 'Requests'], ['ledger', 'Ledger']].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      {tab === 'ledger' ? <Ledger key="ledger" /> : (
      <div className="board-body">
        <nav className="inbox" aria-label="Client requests">
          <div className="inbox-title">
            Client requests <span className="subtlest">{open.length} open</span>
          </div>
          {board.requests.length === 0 && <p className="note">No requests yet. They appear here when the client asks in the portal.</p>}
          {open.length === 0 && board.requests.length > 0 && <p className="note">No open requests.</p>}
          {open.map(item)}
          {closed.length > 0 && (
            <button type="button" className="inbox-toggle" onClick={() => setShowClosed((v) => !v)} aria-expanded={showClosed}>
              {showClosed ? 'Hide' : 'Show'} closed ({closed.length})
            </button>
          )}
          {showClosed && closed.map(item)}
        </nav>
        <section className="board-main">
          {active ? <RequestView key={active} requestKey={active} projectKey={board.projectKey} onChanged={load} /> : <p className="subtle">Pick a request.</p>}
        </section>
      </div>
      )}
    </main>
  );
}

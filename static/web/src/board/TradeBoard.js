import React, { useCallback, useEffect, useState } from 'react';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import { usd, ago } from '../format';
import { openNew, setupUrl } from '../links';
import RequestView from './RequestView';
import Ledger from './Ledger';
import { PageHeader } from '../ui';
import { useLive, useClock } from '../live';

const STATE = {
  sent: { label: 'With the client', appearance: 'inprogress' },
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
  const [pulse, setPulse] = useState(0);
  useClock();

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

  // Forge Realtime: the moment the client approves or a deal applies, the inbox and the open request refresh.
  const live = useLive('board.live', () => {
    load();
    setPulse((n) => n + 1);
  });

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
        <PageHeader title="Trade Board" />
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
      {r.proposal?.status === 'sent' && r.proposal.openOffer ? (
        <span className={`pill ${r.proposal.openOffer.by === 'client' ? 'pill-offer' : 'pill-wait'}`}>
          {r.proposal.openOffer.by === 'client' ? `Offer in: ${usd(r.proposal.openOffer.price)}` : `Countered ${usd(r.proposal.openOffer.price)}`}
        </span>
      ) : (
        r.proposal && STATE[r.proposal.status] && <Lozenge appearance={STATE[r.proposal.status].appearance}>{STATE[r.proposal.status].label}</Lozenge>
      )}
    </button>
  );
  return (
    <main className="board">
      <PageHeader
        title="Trade Board"
        live={live}
        line={`${board.projectName} · fixed price ${usd(board.price)} · client approver ${board.approvers.map((a) => a.displayName).join(', ') || 'not set'}`}
      >
        <div className="tabs" role="tablist" aria-label="Trade Board views">
          {[['requests', 'Requests'], ['ledger', 'Ledger']].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </PageHeader>
      {tab === 'ledger' ? <Ledger key="ledger" /> : (
      <div className="board-body">
        <nav className="inbox" aria-label="Client requests">
          <div className="inbox-title">
            <span>Client requests</span> <span className="count">{open.length} open</span>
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
          {active ? <RequestView key={active} requestKey={active} projectKey={board.projectKey} onChanged={load} pulse={pulse} live={live} boardSignal={(() => { const r = board.requests.find((x) => x.key === active); return r ? `${r.proposal?.status || ''}/${r.statusCategory || ''}/${r.proposal?.offerCount || 0}` : ''; })()} /> : <p className="subtle">Pick a request.</p>}
        </section>
      </div>
      )}
    </main>
  );
}

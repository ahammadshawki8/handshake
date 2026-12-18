import React, { useCallback, useEffect, useRef, useState } from 'react';
import { rovo } from '@forge/bridge';
import Button from '@atlaskit/button/new';
import Textfield from '@atlaskit/textfield';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import { usd, hrs, ago, scopeName } from '../format';
import { openNew } from '../links';
import BalanceBar from './BalanceBar';
import OptionCard from './OptionCard';
import QrCode from './QrCode';

const POLL_MS = 5000;

function ProposalBanner({ request, onResend, busy }) {
  const p = request.proposal;
  if (!p) return null;
  const who = request.approvers.map((a) => a.displayName).join(' or ') || 'the client';
  const chosen = p.chosenOptionId && (p.clientOptions || []).find((c) => c.id === p.chosenOptionId);
  if (p.status === 'sent') {
    return (
      <section className="sent" aria-label="Sent to the client">
        <div className="sent-text">
          <Lozenge appearance="inprogress">Waiting for {who}</Lozenge>
          <h3>Options sent {ago(p.sentAt)}</h3>
          <p className="subtle">
            Proposal {p.number}: {p.optionCount} options for "{p.request.summary}", {hrs(p.request.estimateH)}. {who} gets an approval request in the portal.
          </p>
          <div className="links">
            <a href={request.portalUrl} onClick={openNew(request.portalUrl)}>
              Open the client view
            </a>
          </div>
        </div>
        <div className="sent-qr">
          <QrCode value={request.portalUrl} label={`QR code for ${request.key} in the client portal`} />
          <span className="note">Scan to open on a phone</span>
        </div>
      </section>
    );
  }
  if (p.status === 'approved') {
    return (
      <SectionMessage appearance="success" title={`${who} chose: ${chosen ? chosen.title : 'an option'}`}>
        <p>Approved {ago(p.decidedAt)}. Handshake is applying the deal to the plan and the contract.</p>
      </SectionMessage>
    );
  }
  if (p.status === 'void') {
    return (
      <SectionMessage appearance="warning" title="The plan changed while the client was deciding">
        <p>{p.voidReason || 'Proposal ' + p.number + ' no longer matches the plan, so the approval was refused.'} Fresh options are below. Send them when you are happy.</p>
        <div style={{ marginTop: 8 }}>
          <Button appearance="primary" onClick={onResend} isLoading={busy}>
            Send fresh options
          </Button>
        </div>
      </SectionMessage>
    );
  }
  if (p.status === 'declined') {
    return (
      <SectionMessage appearance="information" title={`${who} declined every option`}>
        <p>Talk to the client, adjust the estimate or the optional tasks, and send new options.</p>
      </SectionMessage>
    );
  }
  return null;
}

// One client request on the Trade Board: size it, see the fair trades, try a swap, send to the client.
export default function RequestView({ requestKey, projectKey, onChanged }) {
  const [request, setRequest] = useState(null);
  const [error, setError] = useState(null);
  const [name, setName] = useState('');
  const [hours, setHours] = useState('');
  const [trades, setTrades] = useState(null);
  const [selected, setSelected] = useState(null);
  const [custom, setCustom] = useState({ keys: [], result: null });
  const [busy, setBusy] = useState(null);
  const lastStatus = useRef(null);

  const load = useCallback(async () => {
    const r = await call('board.request', { requestKey });
    setRequest(r);
    return r;
  }, [requestKey]);

  const find = useCallback(
    async (summary, estimateH) => {
      setBusy('find');
      setError(null);
      setSelected(null);
      setCustom({ keys: [], result: null });
      try {
        setTrades(await call('board.findTrades', { requestKey, summary, estimateH: Number(estimateH) }));
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(null);
      }
    },
    [requestKey],
  );

  useEffect(() => {
    let alive = true;
    setRequest(null);
    setTrades(null);
    load()
      .then((r) => {
        if (!alive) return;
        const draft = r.draft || r.proposal?.request;
        setName(draft?.summary || scopeName(r.summary));
        setHours(draft?.estimateH ? String(draft.estimateH) : '');
        lastStatus.current = r.proposal?.status || null;
        if (draft?.estimateH) find(draft.summary, draft.estimateH);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [load, find]);

  // While the client decides, check every few seconds; F7 replaces this with Forge Realtime.
  useEffect(() => {
    if (request?.proposal?.status !== 'sent') return undefined;
    const t = setInterval(async () => {
      try {
        const p = await call('board.proposal', { requestKey });
        if (p && p.status !== lastStatus.current) {
          lastStatus.current = p.status;
          const r = await load();
          if (p.status === 'void') find(r.proposal.request.summary, r.proposal.request.estimateH);
          onChanged();
        }
      } catch {
        /* keep polling */
      }
    }, POLL_MS);
    return () => clearInterval(t);
  }, [request?.proposal?.status, requestKey, load, find, onChanged]);

  async function toggleCustom(key) {
    const keys = custom.keys.includes(key) ? custom.keys.filter((k) => k !== key) : [...custom.keys, key];
    setSelected(null);
    if (!keys.length) return setCustom({ keys, result: null });
    setCustom({ keys, result: null, loading: true });
    try {
      const result = await call('board.evaluateSwap', { keys, summary: trades.request.summary, estimateH: trades.request.estimateH });
      setCustom({ keys, result });
    } catch (e) {
      setCustom({ keys, result: null });
      setError(e.message);
    }
  }

  async function send() {
    setBusy('send');
    setError(null);
    try {
      await call('board.send', { requestKey, summary: trades.request.summary, estimateH: trades.request.estimateH });
      const r = await load();
      lastStatus.current = r.proposal?.status;
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  function askScopeBroker() {
    const prompt = [
      `Client request ${requestKey} on project ${projectKey}: "${request.summary}".`,
      request.description ? `The client wrote: ${request.description}` : '',
      'Which clause of the contract covers this, and what could we fairly trade for it?',
    ]
      .filter(Boolean)
      .join(' ');
    rovo.open({ type: 'forge', agentKey: 'scope-broker', agentName: 'Scope Broker', prompt }).catch(() => setError('Rovo is not available on this site.'));
  }

  if (!request) {
    return error ? (
      <SectionMessage appearance="error">
        <p>{error}</p>
      </SectionMessage>
    ) : (
      <div className="center">
        <Spinner size="large" label="Opening the request" />
      </div>
    );
  }

  const status = request.proposal?.status;
  const locked = status === 'approved';
  const pick = custom.result?.ok ? custom.result.option : trades?.options.find((o) => o.id === selected) || null;
  const optional = (trades?.scope || []).filter((i) => i.optional);
  const blockedByKey = Object.fromEntries((trades?.blocked || []).map((b) => [b.key, b]));
  const approverNames = request.approvers.map((a) => a.displayName).join(' or ');

  return (
    <div className="stack request">
      <header className="request-head">
        <div className="row">
          {request.reporter?.avatar && <img className="avatar" src={request.reporter.avatar} alt="" />}
          <div>
            <div className="subtle">
              {request.reporter?.displayName || 'The client'} asked {ago(request.created)} · {request.key}
            </div>
            <h2 className="request-title">{request.summary}</h2>
          </div>
        </div>
        {request.description && <blockquote className="quote">{request.description}</blockquote>}
      </header>

      <ProposalBanner request={request} onResend={send} busy={busy === 'send'} />

      {!locked && (
        <section className="prepare" aria-label="Size the request">
          <label className="field" htmlFor="hs-name">
            New work, as it will appear in the plan
            <Textfield id="hs-name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field" htmlFor="hs-hours">
            Your estimate (hours)
            <Textfield id="hs-hours" type="number" min={0.5} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} />
          </label>
          <div className="row prepare-actions">
            <Button onClick={askScopeBroker}>Ask Scope Broker</Button>
            <Button appearance="primary" isDisabled={!(Number(hours) > 0) || !name.trim()} isLoading={busy === 'find'} onClick={() => find(name, hours)}>
              {trades ? 'Update options' : 'Find fair options'}
            </Button>
          </div>
        </section>
      )}

      {error && (
        <SectionMessage appearance="error">
          <p>{error}</p>
        </SectionMessage>
      )}

      {trades && !locked && (
        <>
          <BalanceBar
            addedH={trades.request.estimateH}
            addedLabel={`${trades.request.summary}, ${hrs(trades.request.estimateH)}`}
            releasedH={pick?.releasedH || 0}
            paidH={pick?.payH || 0}
            paidUSD={pick?.price || 0}
            deferred={pick?.kind === 'defer'}
          />

          <div className="spread">
            <h3 className="section">Fair options</h3>
            <span className="note">
              Fixed price {usd(trades.price)} · {hrs(trades.scopeH)} planned of {hrs(trades.budgetH)}
              {trades.baseline.changedSinceLock ? ' · plan changed since scope was locked' : ''}
            </span>
          </div>
          <div className="options">
            {trades.options.map((o) => (
              <OptionCard key={o.id} option={o} selected={!custom.result?.ok && selected === o.id} onSelect={() => { setCustom({ keys: [], result: null }); setSelected(o.id); }} />
            ))}
          </div>

          {optional.length > 0 && (
            <section className="custom" aria-label="Try your own swap">
              <div className="spread">
                <h3 className="section">Try your own swap</h3>
                <span className="note">Pick optional tasks to see if they can go.</span>
              </div>
              <div className="chips">
                {optional.map((i) => (
                  <button
                    type="button"
                    key={i.key}
                    className={`chip ${custom.keys.includes(i.key) ? 'on' : ''} ${blockedByKey[i.key] ? 'warn' : ''}`}
                    aria-pressed={custom.keys.includes(i.key)}
                    onClick={() => toggleCustom(i.key)}
                  >
                    {i.summary} <span className="chip-h">{hrs(i.estimateH)}</span>
                  </button>
                ))}
              </div>
              {custom.loading && <Spinner size="small" label="Checking" />}
              {custom.result && !custom.result.ok && (
                <div className="blocked" role="alert">
                  <b>This swap is not possible</b>
                  <ul>
                    {custom.result.blocked.flatMap((b) => b.reasons.map((r) => <li key={b.key + r.text}>{r.text}</li>))}
                  </ul>
                </div>
              )}
              {custom.result?.ok && (
                <div className="custom-ok">
                  <OptionCard option={custom.result.option} selected onSelect={() => {}} />
                  {custom.result.pulledIn.length > 0 && <p className="note">Also moves {custom.result.pulledIn.map((p) => p.summary).join(', ')}, which depend on your pick.</p>}
                </div>
              )}
            </section>
          )}

          {status !== 'sent' && status !== 'void' && (
            <div className="send-bar">
              <span className="subtle">
                {approverNames ? `${approverNames} will see these ${trades.options.length} options in plain words, without hours or rates.` : 'Add the client approver in Handshake setup first.'}
              </span>
              <Button appearance="primary" isDisabled={!approverNames} isLoading={busy === 'send'} onClick={send}>
                Send to client
              </Button>
            </div>
          )}
          {status === 'sent' && (
            <div className="send-bar">
              <span className="subtle">Changed the estimate or the plan? Sending again replaces the options the client sees.</span>
              <Button isLoading={busy === 'send'} onClick={send}>
                Send updated options
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

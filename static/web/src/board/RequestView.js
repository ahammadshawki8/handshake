import React, { useCallback, useEffect, useRef, useState } from 'react';
import { rovo } from '@forge/bridge';
import Textfield from '@atlaskit/textfield';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import { usd, hrs, ago, scopeName } from '../format';
import { openNew } from '../links';
import BalanceBar from './BalanceBar';
import OptionCard, { titleAt } from './OptionCard';
import QrCode from './QrCode';
import OfferBuilder from './OfferBuilder';
import Negotiation from './Negotiation';
import BrandMark from '../BrandMark';
import { Btn, JourneyTrack } from '../ui';

const POLL_MS = 5000; // only when Forge Realtime is not available
const SAFETY_POLL_MS = 20000; // with Realtime, a slow safety net

const STEPS = ['Estimate the work', 'Review fair options', 'Build your offer', 'Negotiate', 'Plan and contract updated'];

// After the client approves (F7): applying, applied with what changed, or held with the reason.
function DealResult({ request, who, chosen, onApplyAnyway, busy }) {
  const p = request.proposal;
  const deal = request.deal;
  const negotiated = (p.offers || []).some((o) => o.optionId === p.chosenOptionId);
  const title = `${negotiated ? `Agreed with ${who}` : `${who} chose`}: ${chosen ? chosen.title : 'an option'}`;
  if (deal?.status === 'held') {
    return (
      <SectionMessage appearance="warning" title={`${title}. Handshake held the deal`}>
        <p>
          {deal.holdReason === 'stale'
            ? 'The plan changed between the approval and applying it, so nothing was changed. Check the plan, then apply anyway or send fresh options.'
            : 'The request was approved in Jira without a choice in Handshake, so nothing was changed. Ask the client to choose in the portal, or send fresh options.'}
        </p>
        {deal.holdReason === 'stale' && (
          <div style={{ marginTop: 8 }}>
            <Btn kind="secondary" onClick={onApplyAnyway} loading={busy}>
              Apply anyway
            </Btn>
          </div>
        )}
      </SectionMessage>
    );
  }
  if (deal?.status !== 'applied') {
    return (
      <SectionMessage appearance="success" title={title}>
        <div className="row">
          <Spinner size="small" label="Applying" />
          <span>Approved {ago(p.decidedAt)}. Updating the plan and writing the change agreement.</span>
        </div>
      </SectionMessage>
    );
  }
  const added = deal.changes.filter((c) => c.type === 'added');
  const moved = deal.changes.filter((c) => c.type === 'moved');
  return (
    <section className="deal" aria-label="Deal applied">
      <div className="deal-head">
        <BrandMark size={44} animate label="" />
        <div>
        <Lozenge appearance="success">Agreed and applied</Lozenge>
        <h3>{title}</h3>
        <p className="subtle">Applied {ago(deal.appliedAt)}. The approved scope is now version {deal.baselineVersion}.</p>
        {(() => {
          const i = (p.clientOptions || []).findIndex((c) => c.id === p.chosenOptionId);
          const o = p.options?.[i];
          const rounds = (p.offers || []).filter((x) => x.optionId === p.chosenOptionId).length;
          if (!o || (o.suggestedPrice === undefined && !rounds) || (o.suggestedPrice === o.price && !rounds)) return null;
          return (
            <p className="negotiated-line">
              Agreed at {usd(o.price)}
              {o.suggestedPrice !== undefined && o.suggestedPrice !== o.price ? `, Handshake suggested ${usd(o.suggestedPrice)}` : ''}
              {rounds ? `, after ${rounds} offer${rounds === 1 ? '' : 's'}` : ''}.
            </p>
          );
        })()}
        </div>
      </div>
      <ul className="deal-changes">
        {added.map((c) => (
          <li key={c.key} className="flash">
            <span className="deal-tag add">{c.deferred ? 'Planned for phase 2' : 'Added'}</span>
            <span className="key">{c.key}</span> {c.summary}, {hrs(c.estimateH)}
          </li>
        ))}
        {moved.map((c) => (
          <li key={c.key} className="flash">
            <span className="deal-tag move">Moved to phase 2</span>
            <span className="key">{c.key}</span> {c.summary}, {hrs(c.estimateH)}
          </li>
        ))}
      </ul>
      <div className="links">
        {deal.annex?.url && (
          <a href={deal.annex.url} onClick={openNew(deal.annex.url)}>
            Change agreement in Confluence
          </a>
        )}
        <a href={request.portalUrl} onClick={openNew(request.portalUrl)}>
          What the client sees
        </a>
      </div>
    </section>
  );
}

function ProposalBanner({ request, onResend, onApplyAnyway, busy }) {
  const p = request.proposal;
  if (!p) return null;
  const who = request.approvers.map((a) => a.displayName).join(' or ') || 'the client';
  const chosen = p.chosenOptionId && (p.clientOptions || []).find((c) => c.id === p.chosenOptionId);
  if (p.status === 'sent') {
    return (
      <section className="sent" aria-label="Sent to the client">
        <div className="sent-text">
          <span className="waiting"><i aria-hidden="true" />Waiting for {who}</span>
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
  if (p.status === 'approved') return <DealResult request={request} who={who} chosen={chosen} onApplyAnyway={onApplyAnyway} busy={busy} />;
  if (p.status === 'void') {
    return (
      <SectionMessage appearance="warning" title="The plan changed while the client was deciding">
        <p>{p.voidReason || 'Proposal ' + p.number + ' no longer matches the plan, so the approval was refused.'} Fresh options are below. Send them when you are happy.</p>
        <div style={{ marginTop: 8 }}>
          <Btn onClick={onResend} loading={busy}>
            Send fresh options
          </Btn>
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
export default function RequestView({ requestKey, projectKey, onChanged, pulse = 0, live = false, boardSignal = '' }) {
  const [request, setRequest] = useState(null);
  const [error, setError] = useState(null);
  const [name, setName] = useState('');
  const [hours, setHours] = useState('');
  const [trades, setTrades] = useState(null);
  const [selected, setSelected] = useState(null);
  const [custom, setCustom] = useState({ keys: [], result: null });
  const [affected, setAffected] = useState(null);
  const [goodwill, setGoodwill] = useState({ open: false, reason: '' });
  // The agency's offer: per option, is it sent, at what price, with what terms. 'own' is the agency's own swap.
  const [picks, setPicks] = useState({});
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
        const t = await call('board.findTrades', { requestKey, summary, estimateH: Number(estimateH) });
        setTrades(t);
        setPicks(Object.fromEntries(t.options.map((o) => [o.id, { included: true, price: String(o.price), terms: '' }])));
        setAffected(null);
        const keys = [...new Set([...t.options.flatMap((o) => o.swapped.map((s) => s.key)), ...t.blocked.map((b) => b.key)])];
        // Who is affected comes from Teamwork Graph and can take a few seconds; the options show first.
        if (keys.length) call('board.affected', { keys }).then(setAffected).catch(() => setAffected({ source: 'jira', byKey: {}, people: {} }));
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
        lastStatus.current = r.proposal ? `${r.proposal.status}/${r.deal?.status || ''}/${r.proposal.offerCount || 0}` : null;
        if (draft?.estimateH) find(draft.summary, draft.estimateH);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [load, find]);

  // What changed since we last looked? Forge Realtime tells the board the moment the client acts (pulse);
  // a slow poll stays as a safety net, and becomes the main path when Realtime is not available.
  const settled = (r) => {
    const s = r?.proposal?.status;
    return !(s === 'sent' || (s === 'approved' && !['applied', 'held'].includes(r?.deal?.status)));
  };
  const watching = request && !settled(request);
  const refresh = useCallback(async (force = false) => {
    const p = await call('board.proposal', { requestKey });
    const now = p ? `${p.status}/${p.deal?.status || ''}/${p.offerCount || 0}` : null;
    if (p && (force || now !== lastStatus.current)) {
      lastStatus.current = now;
      const r = await load();
      if (p.status === 'void' && r.proposal?.request) find(r.proposal.request.summary, r.proposal.request.estimateH);
      onChanged();
    }
  }, [requestKey, load, find, onChanged]);
  useEffect(() => {
    if (pulse) refresh(true).catch(() => {}); // a live event always reloads: two quick events must not race
  }, [pulse, refresh]);
  // The inbox is reloaded on every live event; when its view of this request moves on, follow it.
  const seenSignal = useRef(boardSignal);
  useEffect(() => {
    if (boardSignal && seenSignal.current && boardSignal !== seenSignal.current) refresh(true).catch(() => {});
    seenSignal.current = boardSignal;
  }, [boardSignal, refresh]);
  useEffect(() => {
    if (!watching) return undefined;
    const t = setInterval(() => refresh().catch(() => {}), live ? SAFETY_POLL_MS : POLL_MS);
    return () => clearInterval(t);
  }, [watching, live, refresh]);

  async function toggleCustom(key) {
    const keys = custom.keys.includes(key) ? custom.keys.filter((k) => k !== key) : [...custom.keys, key];
    setSelected(null);
    setPicks(({ own, ...rest }) => rest); // a different swap is a different option: add it to the offer again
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
      const ownOn = custom.result?.ok && picks.own?.included;
      const chosen = [...trades.options.map((o) => ({ id: o.id, ...(picks[o.id] || { included: true }) })), ...(ownOn ? [{ id: 'own', ...picks.own }] : [])]
        .filter((x) => x.included)
        .map((x) => ({ id: x.id, price: x.price, terms: x.terms }));
      await call('board.send', { requestKey, summary: trades.request.summary, estimateH: trades.request.estimateH, picks: chosen, customKeys: ownOn ? custom.keys : [] });
      const r = await load();
      lastStatus.current = r.proposal ? `${r.proposal.status}/${r.deal?.status || ''}/${r.proposal.offerCount || 0}` : null;
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function giveGoodwill() {
    setBusy('goodwill');
    setError(null);
    try {
      await call('board.goodwill', { requestKey, summary: trades.request.summary, estimateH: trades.request.estimateH, reason: goodwill.reason });
      setGoodwill({ open: false, reason: '' });
      await load();
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function negotiate(name, fn) {
    setBusy(name);
    setError(null);
    try {
      await fn();
      lastStatus.current = null;
      await load();
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }
  const acceptOffer = () => negotiate('accept', () => call('board.acceptOffer', { requestKey }));
  const counterOffer = (price, note) => negotiate('counter', () => call('board.counterOffer', { requestKey, price, note }));
  const declineOffer = (note) => negotiate('decline', () => call('board.declineOffer', { requestKey, note }));

  // Rovo has to be turned on for the site. Say so plainly instead of a button that does nothing.
  async function openBroker(prompt) {
    const enabled = await rovo.isEnabled().catch(() => true);
    if (!enabled) {
      setError('Rovo is not turned on for this site yet, so Scope Broker cannot open. A site admin can turn Rovo on in admin.atlassian.com; everything else in Handshake works without it.');
      return;
    }
    rovo.open({ type: 'forge', agentKey: 'scope-broker', agentName: 'Scope Broker', prompt }).catch(() => setError('Rovo is not available on this site.'));
  }
  function askBrokerCounter(offer, counter) {
    const p = request.proposal;
    const title = (p.clientOptions || []).find((c) => c.id === offer.optionId)?.title;
    const past = request.pricing?.past;
    openBroker(
      [
        `Client request ${requestKey} on project ${projectKey}: "${p.request.summary}", estimated at ${hrs(p.request.estimateH)} at USD ${request.pricing?.rate}/h.`,
        `We offered "${title}" at ${usd(offer.listPrice)}. ${offer.name} offered ${usd(offer.price)}${offer.note ? ` and wrote: "${offer.note}"` : ''}.`,
        counter ? `I am thinking of countering at ${usd(counter)}.` : '',
        past?.deals ? `On this project, agreed prices averaged ${Math.round(past.ratio * 100)}% of the suggestion over ${past.deals} deals.` : '',
        'Suggest a fair counter-offer with one line of reasoning I can send to the client.',
      ].filter(Boolean).join(' '),
    );
  }
  function draftTerms(row) {
    openBroker(
      [
        `Client request ${requestKey} on project ${projectKey}: "${trades.request.summary}".`,
        request.description ? `The client wrote: "${request.description}"` : '',
        `We will offer "${row.title}"${row.priceEditable ? ` for ${usd(Number(row.price) || 0)}` : ''}.`,
        'Draft one or two short sentences of contract terms for this option in plain words for the client, such as when payment is due.',
        'Use only facts from this message: do not add languages, features, dates or amounts that are not written here. No hours or rates.',
      ].filter(Boolean).join(' '),
    );
  }

  async function applyAnyway() {
    setBusy('apply');
    setError(null);
    try {
      await call('board.applyAnyway', { requestKey });
      lastStatus.current = null;
      await load();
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
    openBroker(prompt);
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
  const gaveGoodwill = request.deal?.kind === 'goodwill' && request.deal.status === 'applied';
  const locked = status === 'approved' || gaveGoodwill;
  const pick = custom.result?.ok ? custom.result.option : trades?.options.find((o) => o.id === selected) || null;
  const optional = (trades?.scope || []).filter((i) => i.optional);
  const blockedByKey = Object.fromEntries((trades?.blocked || []).map((b) => [b.key, b]));
  const approverNames = request.approvers.map((a) => a.displayName).join(' or ');

  // Where this request is on the journey (the track at the top).
  let trackAt = 0;
  let trackDone = false;
  let trackBusy = false;
  if (gaveGoodwill || (status === 'approved' && request.deal?.status === 'applied')) trackDone = true;
  else if (status === 'approved') [trackAt, trackBusy] = [4, request.deal?.status !== 'held'];
  else if (status === 'sent') [trackAt, trackBusy] = [3, true];
  else if (status === 'void') trackAt = 2;
  else if (trades) trackAt = selected || custom.result?.ok ? 2 : 1;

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

      <JourneyTrack steps={STEPS} current={trackAt} done={trackDone} busy={trackBusy} />

      {gaveGoodwill && (
        <section className="deal goodwill" aria-label="Given as goodwill">
          <div className="deal-head">
            <Lozenge appearance="removed">Given as goodwill</Lozenge>
            <h3>{request.deal.changes[0]?.summary} is added at no charge</h3>
            <p className="subtle">Recorded in the ledger with your reason. The client was told the price stays the same.</p>
          </div>
        </section>
      )}

      {!gaveGoodwill && <ProposalBanner request={request} onResend={send} onApplyAnyway={applyAnyway} busy={busy === 'send' || busy === 'apply'} />}

      {status === 'sent' && (
        <Negotiation
          key={(request.proposal.offers || []).length}
          proposal={request.proposal}
          pricing={request.pricing}
          who={approverNames || 'The client'}
          onAccept={acceptOffer}
          onCounter={counterOffer}
          onDecline={declineOffer}
          onAskBroker={askBrokerCounter}
          busy={busy}
        />
      )}

      {!locked && (
        <section className="prepare" aria-label="Size the request">
          <h3 className="step-title"><span className="step-n">1</span> How much work is it?</h3>
          <label className="field" htmlFor="hs-name">
            New work, as it will appear in the plan
            <Textfield id="hs-name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field" htmlFor="hs-hours">
            Your estimate (hours)
            <Textfield id="hs-hours" type="number" min={0.5} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} />
          </label>
          <div className="row prepare-actions">
            <Btn kind="secondary" onClick={askScopeBroker}>
              Ask Scope Broker
            </Btn>
            <Btn kind={trades ? 'secondary' : 'primary'} disabled={!(Number(hours) > 0) || !name.trim()} loading={busy === 'find'} onClick={() => find(name, hours)}>
              {trades ? 'Update options' : 'Find fair options'}
            </Btn>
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
            paidUSD={pick ? (pick === custom.result?.option ? Number(picks.own?.price ?? pick.price) : Number(picks[pick.id]?.price ?? pick.price)) || 0 : 0}
            deferred={pick?.kind === 'defer'}
          />

          <div className="spread">
            <h3 className="step-title"><span className="step-n">2</span> Fair options</h3>
            <span className="note">
              Fixed price {usd(trades.price)} · {hrs(trades.scopeH)} planned of {hrs(trades.budgetH)}
              {trades.baseline.changedSinceLock ? ' · plan changed since scope was locked' : ''}
            </span>
          </div>
          <div className="options">
            {trades.options.map((o) => (
              <OptionCard
                key={o.id}
                option={o}
                affected={affected}
                selected={!custom.result?.ok && selected === o.id}
                onSelect={() => { setCustom({ keys: [], result: null }); setSelected(o.id); }}
                included={picks[o.id]?.included ?? true}
                onInclude={(included) => setPicks({ ...picks, [o.id]: { ...(picks[o.id] || { price: String(o.price), terms: '' }), included } })}
                price={picks[o.id]?.price}
              />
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
                  {custom.result.blocked.some((b) => affected?.byKey?.[b.key]?.downstream?.length) && (
                    <p className="blocked-people">
                      Moving it would hold up{' '}
                      {custom.result.blocked
                        .flatMap((b) => (affected.byKey[b.key]?.downstream || []).map((d) => `${d.assignee?.displayName || 'nobody yet'} on ${d.summary}`))
                        .join(', ')}
                      {affected.byKey[custom.result.blocked[0].key]?.source === 'teamwork-graph' ? ' (Teamwork Graph).' : '.'}
                    </p>
                  )}
                </div>
              )}
              {custom.result?.ok && (
                <div className="custom-ok">
                  <OptionCard
                    option={custom.result.option}
                    affected={affected}
                    selected
                    onSelect={() => {}}
                    included={Boolean(picks.own?.included)}
                    onInclude={(included) => setPicks({ ...picks, own: { price: String(custom.result.option.price), terms: '', ...(picks.own || {}), included } })}
                    price={picks.own?.included ? picks.own.price : undefined}
                    addLabel="Add to your offer"
                  />
                  {custom.result.pulledIn.length > 0 && <p className="note">Also moves {custom.result.pulledIn.map((p) => p.summary).join(', ')}, which depend on your pick.</p>}
                </div>
              )}
            </section>
          )}

          {status !== 'void' && (
            <OfferBuilder
              rows={[
                ...trades.options.map((o) => ({
                  id: o.id,
                  title: titleAt(o, picks[o.id]?.price),
                  suggested: o.price,
                  priceEditable: o.kind !== 'defer',
                  included: picks[o.id]?.included ?? true,
                  price: picks[o.id]?.price ?? String(o.price),
                  terms: picks[o.id]?.terms ?? '',
                })),
                ...(custom.result?.ok && picks.own
                  ? [{ id: 'own', own: true, title: titleAt(custom.result.option, picks.own.price), suggested: custom.result.option.price, priceEditable: true, included: Boolean(picks.own.included), price: picks.own.price, terms: picks.own.terms || '' }]
                  : []),
              ]}
              approverNames={approverNames}
              onChange={(id, patch) => setPicks((all) => ({ ...all, [id]: { ...(all[id] || {}), ...patch } }))}
              onSend={send}
              onDraftTerms={draftTerms}
              busy={busy === 'send'}
              resend={status === 'sent'}
            />
          )}
          <div className="goodwill-row">
            {!goodwill.open ? (
              <button type="button" className="link-btn" onClick={() => setGoodwill({ ...goodwill, open: true })}>
                Do it as goodwill instead
              </button>
            ) : (
              <div className="goodwill-form">
                <label className="field" htmlFor="hs-goodwill">
                  Why give this away? It goes in the ledger.
                  <textarea id="hs-goodwill" rows={2} value={goodwill.reason} onChange={(e) => setGoodwill({ ...goodwill, reason: e.target.value })} />
                </label>
                <div className="spread">
                  <span className="note money-note">The agency absorbs {hrs(trades.request.estimateH)}, worth {usd(trades.request.estimateH * trades.rate)}. No client approval needed.</span>
                  <div className="row">
                    <Btn kind="quiet" onClick={() => setGoodwill({ open: false, reason: '' })}>
                      Cancel
                    </Btn>
                    <Btn kind="secondary" disabled={goodwill.reason.trim().length < 5} loading={busy === 'goodwill'} onClick={giveGoodwill}>
                      Give it as goodwill
                    </Btn>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

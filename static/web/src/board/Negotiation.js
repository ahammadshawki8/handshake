import React, { useState } from 'react';
import { usd, ago } from '../format';
import { Btn, MoneyDial, OfferLog } from '../ui';

const round10 = (n) => Math.round(n / 10) * 10;

// Where the two numbers sit: the client's offer, your listed price, and the middle. One glance shows the gap.
function GapBar({ offer, listed, counter }) {
  const top = Math.max(listed, offer, Number(counter) || 0) * 1.1 || 1;
  const at = (v) => `${Math.min(100, Math.max(0, (v / top) * 100))}%`;
  const lo = Math.min(offer, listed);
  const hi = Math.max(offer, listed);
  return (
    <div className="gap" aria-hidden="true">
      <div className="gap-track">
        <span className="gap-span" style={{ left: at(lo), width: `calc(${at(hi)} - ${at(lo)})` }} />
        <span className="gap-mark theirs" style={{ left: at(offer) }}><i />{usd(offer)}</span>
        <span className="gap-mark yours" style={{ left: at(listed) }}><i />{usd(listed)}</span>
        {counter !== '' && Number(counter) >= 0 && Number(counter) !== offer && Number(counter) !== listed && (
          <span className="gap-mark counter" style={{ left: at(Number(counter)) }}><i />{usd(Number(counter))}</span>
        )}
      </div>
    </div>
  );
}

// The negotiation table on the Trade Board, while a proposal is with the client (status "sent").
export default function Negotiation({ proposal, pricing, who, onAccept, onCounter, onDecline, onAskBroker, busy }) {
  const offers = proposal.offers || [];
  const open = offers.find((o) => o.status === 'open');
  const titleOf = Object.fromEntries((proposal.clientOptions || []).map((c) => [c.id, c.title]));
  // The open client offer is the card above; the log shows how we got here.
  const log = offers.filter((o) => !(o.status === 'open' && o.by === 'client')).map((o) => ({ ...o, optionTitle: titleOf[o.optionId] }));
  const detailOf = Object.fromEntries((proposal.clientOptions || []).map((c) => [c.id, c.detail]));
  const [mode, setMode] = useState(null); // 'counter' | 'decline'
  const listed = open ? open.listPrice : 0;
  const middle = open ? round10((open.price + listed) / 2) : 0;
  const [counter, setCounter] = useState(String(middle));
  const [note, setNote] = useState('');
  const past = pricing?.past;
  const pastPrice = open && past?.ratio ? round10(listed * past.ratio) : null;

  if (!offers.length) {
    return (
      <section className="table-empty" aria-label="Negotiation">
        <span className="note">
          {who} can approve an option as it is, or offer a different amount on any option that costs money. Offers land here the moment they are made.
        </span>
      </section>
    );
  }

  return (
    <section className="negotiation" aria-label="Negotiation">
      {open && open.by === 'client' && (
        <article className="incoming" key={open.n}>
          <header className="incoming-head">
            <span className="incoming-eyebrow"><i aria-hidden="true" />Offer from {open.name} · round {open.n}</span>
            <span className="note">{ago(open.at)}</span>
          </header>
          <div className="incoming-trade">
            <div className="trade-side">
              <span className="trade-k">{open.name} gives</span>
              <b className="trade-amount">{usd(open.price)}</b>
              <span className="note">instead of {usd(listed)}</span>
            </div>
            <span className="trade-swap" aria-hidden="true">for</span>
            <div className="trade-side">
              <span className="trade-k">You give</span>
              <b className="trade-what">{proposal.request.summary}</b>
              <span className="note">{detailOf[open.optionId]}</span>
            </div>
          </div>
          {open.note && <blockquote className="quote">{open.note}</blockquote>}
          <GapBar offer={open.price} listed={listed} counter={mode === 'counter' ? counter : ''} />

          {!mode && (
            <div className="incoming-actions">
              <Btn loading={busy === 'accept'} onClick={onAccept}>
                Accept {usd(open.price)}
              </Btn>
              <Btn kind="secondary" onClick={() => { setCounter(String(middle)); setMode('counter'); }}>
                Counter
              </Btn>
              <Btn kind="quiet" onClick={() => setMode('decline')}>
                Decline
              </Btn>
            </div>
          )}
          {!mode && <p className="note">Accepting makes it agreed: the approval is recorded in {open.name}'s name, from their binding offer, and the plan and contract update.</p>}

          {mode === 'counter' && (
            <div className="counter">
              <MoneyDial id="hs-counter" label="Your counter-offer" value={counter} onChange={setCounter} max={Math.max(listed, open.price) * 1.5} />
              <div className="chips">
                <button type="button" className={`chip ${Number(counter) === middle ? 'on' : ''}`} onClick={() => setCounter(String(middle))}>
                  Meet in the middle <span className="chip-h">{usd(middle)}</span>
                </button>
                <button type="button" className={`chip ${Number(counter) === listed ? 'on' : ''}`} onClick={() => setCounter(String(listed))}>
                  Hold your price <span className="chip-h">{usd(listed)}</span>
                </button>
                {pastPrice !== null && pastPrice !== middle && pastPrice !== listed && (
                  <button type="button" className={`chip ${Number(counter) === pastPrice ? 'on' : ''}`} onClick={() => setCounter(String(pastPrice))}>
                    Your past deals here <span className="chip-h">{usd(pastPrice)}</span>
                  </button>
                )}
              </div>
              {past?.deals > 0 && (
                <p className="note">
                  On this project, agreed prices averaged {Math.round(past.ratio * 100)}% of Handshake's suggestion over {past.deals} deal{past.deals === 1 ? '' : 's'}.
                </p>
              )}
              <label className="field" htmlFor="hs-counter-note">
                A line for {open.name} (optional)
                <textarea id="hs-counter-note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div className="incoming-actions">
                <Btn kind="quiet" onClick={() => setMode(null)}>
                  Back
                </Btn>
                <Btn kind="secondary" onClick={() => onAskBroker(open, Number(counter))}>
                  Ask Scope Broker
                </Btn>
                <Btn loading={busy === 'counter'} disabled={counter === '' || !(Number(counter) >= 0) || Number(counter) === open.price} onClick={() => onCounter(Number(counter), note)}>
                  Send counter of {usd(Number(counter) || 0)}
                </Btn>
              </div>
            </div>
          )}

          {mode === 'decline' && (
            <div className="counter">
              <label className="field" htmlFor="hs-decline-note">
                Why the price stays at {usd(listed)} (optional)
                <textarea id="hs-decline-note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div className="incoming-actions">
                <Btn kind="quiet" onClick={() => setMode(null)}>
                  Back
                </Btn>
                <Btn kind="secondary" loading={busy === 'decline'} onClick={() => onDecline(note)}>
                  Decline the offer
                </Btn>
              </div>
            </div>
          )}
        </article>
      )}

      {!open && offers.length > 0 && offers[offers.length - 1].status === 'declined' && (
        <div className="waiting-counter">
          {offers[offers.length - 1].by === 'agency' ? (
            <span className="waiting"><i aria-hidden="true" />{who} declined your counter of {usd(offers[offers.length - 1].price)}</span>
          ) : (
            <span className="waiting"><i aria-hidden="true" />You declined the offer of {usd(offers[offers.length - 1].price)}</span>
          )}
          <span className="note">The listed options still stand. {who} can approve one, or make a new offer.</span>
        </div>
      )}

      {open && open.by === 'agency' && (
        <div className="waiting-counter">
          <span className="waiting"><i aria-hidden="true" />Your counter of {usd(open.price)} is with {who}</span>
          <span className="note">They can accept it, decline it or offer again. You will see it here the moment they do.</span>
        </div>
      )}

      <OfferLog offers={log} money={usd} side="agency" title="The negotiation so far" />
    </section>
  );
}

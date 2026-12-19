import React, { useEffect, useState } from 'react';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import BrandMark from '../BrandMark';
import { Btn, MoneyDial, OfferLog } from '../ui';

const money = (n) => `USD ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const round10 = (n) => Math.round(n / 10) * 10;
import { useLive } from '../live';

// The client's view in the JSM portal (Plan.md F5): phone first, plain words, the price difference only.
export default function ClientView() {
  const [view, setView] = useState(null);
  const [error, setError] = useState(null);
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(null);
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState('');
  const [offering, setOffering] = useState(false);
  const [amount, setAmount] = useState('');
  const [offerNote, setOfferNote] = useState('');

  useEffect(() => {
    call('client.view')
      .then(setView)
      .catch((e) => setError(e.message));
  }, []);

  // Forge Realtime: when the agency sends new options or the deal is applied, this view updates by itself.
  useLive('client.live', () => {
    call('client.view')
      .then(setView)
      .catch(() => {});
  });

  async function act(name, fn) {
    setBusy(name);
    setError(null);
    try {
      setView(await fn());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  if (error && !view) return <div className="cv"><p className="cv-error" role="alert">{error}</p></div>;
  if (!view) return <div className="cv center-small"><Spinner size="medium" label="Loading your options" /></div>;
  if (!view.handshake) return null;

  const chosen = view.options?.find((o) => o.id === view.chosenOptionId);
  const picked = view.options?.find((o) => o.id === choice);

  if (view.state === 'preparing' || view.state === 'superseded') {
    return (
      <div className="cv cv-calm">
        <BrandMark size={40} label="" />
        <div>
          <h2>Your agency is preparing options</h2>
          <p>You will get an email when they are ready. {view.approverNames ? `${view.approverNames} will choose one here.` : ''}</p>
        </div>
      </div>
    );
  }

  if (view.state === 'approved') {
    return (
      <div className="cv cv-done" role="status">
        <BrandMark size={76} animate label="Agreed" />
        <h2>Agreed</h2>
        <p className="cv-big">{chosen?.title}</p>
        <p>{chosen?.priceLine}</p>
        {view.applied ? (
          <p className="cv-applied">{view.applied} The change is now part of your contract.</p>
        ) : (
          <p className="cv-soft cv-working"><Spinner size="small" label="" /> Your agency's plan and your contract are being updated now.</p>
        )}
      </div>
    );
  }

  if (view.state === 'void') {
    return (
      <div className="cv cv-calm" role="status">
        <BrandMark size={40} label="" />
        <div>
          <h2>These options are out of date</h2>
          <p>The plan changed while you were deciding, so nothing was approved. Your agency is preparing fresh options and will let you know.</p>
        </div>
      </div>
    );
  }

  if (view.state === 'declined') {
    return (
      <div className="cv cv-calm">
        <BrandMark size={40} label="" />
        <div>
          <h2>You declined these options</h2>
          <p>Your agency has your note and will get back to you.</p>
        </div>
      </div>
    );
  }

  // state === 'sent': choose, approve, or negotiate.
  const open = (view.offers || []).find((o) => o.status === 'open');
  const counter = open && open.by === 'agency' ? open : null;
  const myOffer = open && open.by === 'client' ? open : null;
  const startOffer = (o) => {
    setChoice(o.id);
    // Answering a counter: start between your last offer and theirs. A first offer starts a little under the price.
    const mine = [...(view.offers || [])].reverse().find((x) => x.by === 'client' && x.optionId === o.id);
    const theirs = counter && counter.optionId === o.id ? counter.price : null;
    setAmount(String(mine && theirs !== null ? round10((mine.price + theirs) / 2) : round10(o.priceDelta * 0.85)));
    setOfferNote('');
    setOffering(true);
    setTimeout(() => {
      try {
        document.querySelector('.cv-offer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (e) {
        /* older browsers: the form is still there below the options */
      }
    }, 60);
  };
  const sendOffer = () =>
    act('offer', async () => {
      const v = await call('client.offer', { optionId: choice, price: Number(amount), note: offerNote });
      setOffering(false);
      return v;
    });

  return (
    <div className="cv">
      <header className="cv-head">
        <BrandMark size={36} label="" />
        <div>
          <h2>Choose how to add {view.title}</h2>
          <p className="cv-soft">
            {view.options.length === 1 ? 'An offer' : `${view.options.length} fair options`} from your agency. Your current price is {money(view.price)}. Approve one as it is, or offer a different amount.
          </p>
        </div>
      </header>

      {counter && (
        <article className="cv-counter" aria-label="Counter-offer from your agency">
          <span className="incoming-eyebrow"><i aria-hidden="true" />Your agency countered</span>
          <div className="cv-counter-amount">
            <b>{money(counter.price)}</b>
            <span>for {view.title}. {view.options.find((o) => o.id === counter.optionId)?.detail || ''}</span>
          </div>
          {counter.note && <blockquote className="quote">{counter.note}</blockquote>}
          {view.canChoose && (
            <div className="cv-actions">
              <Btn className="block" loading={busy === 'accept'} onClick={() => act('accept', () => call('client.answerCounter', { accept: true }))}>
                Accept {money(counter.price)}
              </Btn>
              <div className="cv-row cv-row-split">
                <Btn kind="secondary" onClick={() => startOffer(view.options.find((o) => o.id === counter.optionId) || {})}>
                  Offer again
                </Btn>
                <Btn kind="quiet" loading={busy === 'refuse'} onClick={() => act('refuse', () => call('client.answerCounter', { accept: false }))}>
                  Decline
                </Btn>
              </div>
              <p className="cv-soft">Accepting makes this change part of your contract at {money(counter.price)}.</p>
            </div>
          )}
        </article>
      )}

      {!open && view.offers?.length > 0 && view.offers[view.offers.length - 1].status === 'declined' && (() => {
        const last = view.offers[view.offers.length - 1];
        return last.by === 'client' ? (
          <div className="cv-pending" role="status">
            <span className="waiting"><i aria-hidden="true" />Your agency kept the price</span>
            <span className="cv-soft">
              They declined your offer of {money(last.price)} for {last.optionTitle}.{last.reply ? ` "${last.reply}"` : ''} You can approve an option as it is, or make another offer.
            </span>
          </div>
        ) : (
          <div className="cv-pending" role="status">
            <span className="waiting"><i aria-hidden="true" />You declined the counter-offer</span>
            <span className="cv-soft">The options below still stand. You can approve one, or make another offer.</span>
          </div>
        );
      })()}

      {myOffer && (
        <div className="cv-pending" role="status">
          <span className="waiting"><i aria-hidden="true" />Your offer of {money(myOffer.price)} is with your agency</span>
          <span className="cv-soft">For {myOffer.optionTitle}. If they accept, it is agreed. You will see their answer here.</span>
        </div>
      )}

      <div className="cv-options" role="radiogroup" aria-label="Options">
        {view.options.map((o) => (
          <button
            type="button"
            key={o.id}
            role="radio"
            aria-checked={choice === o.id}
            disabled={!view.canChoose}
            className={`cv-option ${choice === o.id ? 'on' : ''}`}
            onClick={() => {
              setChoice(o.id);
              if (offering && !o.negotiable) setOffering(false);
            }}
          >
            <span className="cv-radio" aria-hidden="true" />
            <span className="cv-option-body">
              <b>{o.title}</b>
              <span>{o.detail}</span>
              {o.terms && <span className="cv-terms">Terms: {o.terms}</span>}
              <span className={`cv-price ${o.priceDelta > 0 ? 'money' : ''}`}>{o.priceLine}</span>
            </span>
          </button>
        ))}
      </div>

      {offering && picked?.negotiable && (
        <section className="cv-offer" aria-label="Make an offer">
          <div className="cv-trade">
            <div className="trade-side">
              <span className="trade-k">You get</span>
              <b className="trade-what">{view.title}</b>
              <span className="cv-soft">{picked.detail}</span>
            </div>
            <div className="trade-side">
              <MoneyDial id="cv-amount" label="You offer" value={amount} onChange={setAmount} max={picked.priceDelta} />
              <span className="cv-soft">Listed at {money(picked.priceDelta)}</span>
            </div>
          </div>
          <label htmlFor="cv-offer-note" className="cv-label">A line for your agency (optional)</label>
          <textarea id="cv-offer-note" className="cv-textarea" rows={2} maxLength={500} value={offerNote} onChange={(e) => setOfferNote(e.target.value)} />
          <div className="cv-row">
            <Btn kind="quiet" onClick={() => setOffering(false)}>
              Back
            </Btn>
            <Btn loading={busy === 'offer'} disabled={amount === '' || !(Number(amount) >= 0) || Number(amount) === picked.priceDelta} onClick={sendOffer}>
              Send offer of {money(Number(amount) || 0)}
            </Btn>
          </div>
          <p className="cv-soft">Your offer is binding: if your agency accepts it, the change is agreed at that price and becomes part of your contract.</p>
        </section>
      )}

      {error && <p className="cv-error" role="alert">{error}</p>}

      {view.canChoose ? (
        !offering && (
          <div className="cv-actions">
            <Btn className="block" disabled={!picked} loading={busy === 'approve'} onClick={() => act('approve', () => call('client.approve', { optionId: choice }))}>
              {picked ? (picked.priceDelta > 0 ? `Approve for ${money(picked.priceDelta)}` : 'Approve this option') : 'Choose an option above'}
            </Btn>
            {picked?.negotiable && (
              <Btn kind="secondary" className="block" onClick={() => startOffer(picked)}>
                {myOffer ? 'Change my offer' : 'Offer a different amount'}
              </Btn>
            )}
            {!declining ? (
              <Btn kind="quiet" className="block" onClick={() => setDeclining(true)}>
                None of these work for us
              </Btn>
            ) : (
              <div className="cv-decline">
                <label htmlFor="cv-note">Tell your agency why (optional)</label>
                <textarea id="cv-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="cv-row">
                  <Btn kind="quiet" onClick={() => setDeclining(false)}>
                    Back
                  </Btn>
                  <Btn kind="secondary" loading={busy === 'decline'} onClick={() => act('decline', () => call('client.decline', { note }))}>
                    Send to your agency
                  </Btn>
                </div>
              </div>
            )}
            <p className="cv-soft">Approving makes this change part of your contract.</p>
          </div>
        )
      ) : (
        <p className="cv-soft">{view.approverNames ? `${view.approverNames} makes this choice.` : 'Your approver makes this choice.'}</p>
      )}

      <OfferLog offers={view.offers} money={money} side="client" title="Offers so far" />
    </div>
  );
}

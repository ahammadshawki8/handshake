import React, { useState } from 'react';
import { usd } from '../format';
import { Btn } from '../ui';

// Step 3 on the Trade Board: the agency decides what the client gets. Each fair option can be left out, priced
// differently (Handshake's figure stays as the guide) and given terms in the agency's own words.
export default function OfferBuilder({ rows, approverNames, onChange, onSend, onDraftTerms, busy, resend }) {
  const [termsOpen, setTermsOpen] = useState({});
  const on = rows.filter((r) => r.included);
  const bad = on.find((r) => r.priceEditable && !(Number(r.price) >= 0 && r.price !== ''));
  const count = on.length;

  return (
    <section className="builder" aria-label="Build your offer">
      <div className="builder-head">
        <h3 className="step-title"><span className="step-n">3</span> Build your offer</h3>
        <p className="subtle">
          Choose what {approverNames || 'the client'} sees. Change a price or add terms in your own words; Handshake's figure stays as your guide.
        </p>
      </div>
      <ol className="builder-rows">
        {rows.map((r) => {
          const changed = r.priceEditable && r.price !== '' && Number(r.price) !== r.suggested;
          return (
            <li key={r.id} className={`builder-row ${r.included ? 'on' : 'off'}`}>
              <label className="builder-pick">
                <input type="checkbox" checked={r.included} onChange={(e) => onChange(r.id, { included: e.target.checked })} />
                <span>
                  <b>{r.title}</b>
                  {r.own && <span className="pill pill-own">Your own</span>}
                </span>
              </label>
              <div className="builder-price">
                {r.priceEditable ? (
                  <>
                    <span className="builder-cur">USD</span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={r.price}
                      disabled={!r.included}
                      aria-label={`Price for ${r.title}`}
                      onChange={(e) => onChange(r.id, { price: e.target.value })}
                    />
                  </>
                ) : (
                  <span className="subtle">Nothing to pay now</span>
                )}
              </div>
              <div className="builder-hint">
                {r.priceEditable && (changed ? (
                  <button type="button" className="link-btn" onClick={() => onChange(r.id, { price: String(r.suggested) })}>
                    Back to {usd(r.suggested)}
                  </button>
                ) : (
                  <span className="note">Suggested</span>
                ))}
              </div>
              {r.included && (
                <div className="builder-terms">
                  {termsOpen[r.id] || r.terms ? (
                    <>
                      <label className="field" htmlFor={`terms-${r.id}`}>
                        Terms the client sees, in your words (optional)
                        <textarea id={`terms-${r.id}`} rows={2} maxLength={300} value={r.terms} onChange={(e) => onChange(r.id, { terms: e.target.value })} placeholder="For example: half on approval, half on launch." />
                      </label>
                      <button type="button" className="link-btn" onClick={() => onDraftTerms(r)}>
                        Draft terms with Scope Broker
                      </button>
                    </>
                  ) : (
                    <button type="button" className="link-btn" onClick={() => setTermsOpen({ ...termsOpen, [r.id]: true })}>
                      + Add terms
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="builder-foot">
        <span className="subtle">
          {!approverNames
            ? 'Add the client approver in Handshake setup first.'
            : count
              ? `${approverNames} sees ${count === 1 ? 'one offer' : `${count} options`} in plain words, without hours or rates, and can approve or make a counter-offer.`
              : 'Pick at least one option.'}
        </span>
        <Btn disabled={!approverNames || !count || Boolean(bad)} loading={busy} onClick={onSend}>
          {resend ? 'Send updated offer' : count === 1 ? 'Send 1 option' : `Send ${count} options`}
        </Btn>
      </div>
    </section>
  );
}

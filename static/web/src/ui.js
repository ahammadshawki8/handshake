import React from 'react';
import Spinner from '@atlaskit/spinner';
import BrandMark from './BrandMark';

// The one button style for the main journey: primary (ink), secondary (outline) and quiet (text).
export function Btn({ kind = 'primary', loading = false, disabled = false, children, className = '', ...rest }) {
  return (
    <button type="button" className={`hs-btn ${kind} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && (
        <span className="hs-btn-spin">
          <Spinner size="small" appearance={kind === 'primary' ? 'invert' : 'inherit'} label="Working" />
        </span>
      )}
      <span className={loading ? 'hs-btn-label busy' : 'hs-btn-label'}>{children}</span>
    </button>
  );
}

// The page header every Handshake surface shares: mark, product name, page title, an optional line and actions.
export function PageHeader({ title, line, children, live }) {
  return (
    <header className="hs-head">
      <div className="hs-head-brand">
        <BrandMark size={36} label="" />
        <div className="hs-head-text">
          <span className="hs-eyebrow">
            Handshake
            {live && (
              <span className="hs-live" title="Updates appear the moment the client acts">
                <i aria-hidden="true" /> Live
              </span>
            )}
          </span>
          <h1 className="hs-title">{title}</h1>
          {line && <p className="hs-line">{line}</p>}
        </div>
      </div>
      {children && <div className="hs-head-actions">{children}</div>}
    </header>
  );
}

// The journey track: where this request is, from the estimate to the updated plan.
export function JourneyTrack({ steps, current, done = false, busy = false }) {
  return (
    <ol className="track" aria-label="Progress">
      {steps.map((s, i) => {
        const state = done || i < current ? 'done' : i === current ? 'now' : 'next';
        return (
          <li key={s} className={`track-step ${state}`} aria-current={state === 'now' ? 'step' : undefined}>
            <span className="track-dot" aria-hidden="true">
              {state === 'done' ? (
                <svg viewBox="0 0 16 16" width="12" height="12">
                  <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : state === 'now' && busy ? (
                <span className="track-pulse" />
              ) : (
                i + 1
              )}
            </span>
            <span className="track-label">{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

// A money amount both sides can set quickly: type it, nudge it, or slide it. Used for offers and counter-offers.
export function MoneyDial({ id, label, value, onChange, max, step = 10, currency = 'USD' }) {
  const n = Number(value) || 0;
  const top = Math.max(max || 0, n, step);
  const set = (v) => onChange(String(Math.max(0, Math.round(Number(v) * 100) / 100)));
  return (
    <div className="dial">
      <label htmlFor={id} className="dial-label">{label}</label>
      <div className="dial-row">
        <button type="button" className="dial-step" onClick={() => set(n - step)} aria-label={`${step} less`}>-</button>
        <span className="dial-amount">
          <span className="dial-cur">{currency}</span>
          <input id={id} type="number" inputMode="decimal" min={0} step={step} value={value} onChange={(e) => onChange(e.target.value)} />
        </span>
        <button type="button" className="dial-step" onClick={() => set(n + step)} aria-label={`${step} more`}>+</button>
      </div>
      <input className="dial-range" type="range" min={0} max={top} step={step} value={Math.min(n, top)} onChange={(e) => set(e.target.value)} aria-label={label} />
    </div>
  );
}

// The offers so far, as a short back-and-forth: the client on the left, the agency on the right.
const OFFER_STATUS = { open: 'Waiting for an answer', countered: 'Countered', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Replaced' };
export function OfferLog({ offers, money, side = 'agency', title = 'Offers so far' }) {
  if (!offers?.length) return null;
  return (
    <section className="offer-log" aria-label={title}>
      <h4 className="offer-log-title">{title}</h4>
      <ol>
        {offers.map((o) => {
          const mine = o.by === side;
          return (
            <li key={o.n} className={`offer-bubble ${o.by} ${mine ? 'mine' : 'theirs'} st-${o.status}`}>
              <span className="offer-who">{o.by === 'client' ? (side === 'client' ? 'You' : o.name) : side === 'agency' ? 'You' : 'Your agency'}</span>
              <b className="offer-amount">{money(o.price)}</b>
              {o.optionTitle && <span className="offer-for">on "{o.optionTitle}"</span>}
              {o.note && <span className="offer-note">"{o.note}"</span>}
              {o.reply && <span className="offer-note">Reply: "{o.reply}"</span>}
              <span className="offer-status">{OFFER_STATUS[o.status] || o.status}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

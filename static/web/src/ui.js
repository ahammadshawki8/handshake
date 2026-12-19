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

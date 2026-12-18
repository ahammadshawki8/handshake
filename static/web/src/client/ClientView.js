import React, { useEffect, useState } from 'react';
import Button from '@atlaskit/button/new';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import HandshakeMark from './HandshakeMark';

// The client's view in the JSM portal (Plan.md F5): phone first, plain words, the price difference only.
export default function ClientView() {
  const [view, setView] = useState(null);
  const [error, setError] = useState(null);
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(null);
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    call('client.view')
      .then(setView)
      .catch((e) => setError(e.message));
  }, []);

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
        <HandshakeMark size={40} label="" />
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
        <HandshakeMark size={64} label="Agreed" />
        <h2>Agreed</h2>
        <p className="cv-big">{chosen?.title}</p>
        <p>{chosen?.priceLine}</p>
        {view.applied ? (
          <p className="cv-applied">{view.applied} The change is now part of your contract.</p>
        ) : (
          <p className="cv-soft">Your agency is updating the plan and your contract. Refresh in a moment to see the signed change.</p>
        )}
      </div>
    );
  }

  if (view.state === 'void') {
    return (
      <div className="cv cv-calm" role="status">
        <HandshakeMark size={40} label="" />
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
        <HandshakeMark size={40} label="" />
        <div>
          <h2>You declined these options</h2>
          <p>Your agency has your note and will get back to you.</p>
        </div>
      </div>
    );
  }

  // state === 'sent'
  return (
    <div className="cv">
      <header className="cv-head">
        <HandshakeMark size={32} label="" />
        <div>
          <h2>Choose how to add {view.title}</h2>
          <p className="cv-soft">
            {view.options.length} fair options from your agency. Your current price is USD {Number(view.price).toLocaleString('en-US')}.
          </p>
        </div>
      </header>

      <div className="cv-options" role="radiogroup" aria-label="Options">
        {view.options.map((o) => (
          <button
            type="button"
            key={o.id}
            role="radio"
            aria-checked={choice === o.id}
            disabled={!view.canChoose}
            className={`cv-option ${choice === o.id ? 'on' : ''}`}
            onClick={() => setChoice(o.id)}
          >
            <span className="cv-radio" aria-hidden="true" />
            <span className="cv-option-body">
              <b>{o.title}</b>
              <span>{o.detail}</span>
              <span className={`cv-price ${o.priceDelta > 0 ? 'money' : ''}`}>{o.priceLine}</span>
            </span>
          </button>
        ))}
      </div>

      {error && <p className="cv-error" role="alert">{error}</p>}

      {view.canChoose ? (
        <div className="cv-actions">
          <Button appearance="primary" shouldFitContainer isDisabled={!picked} isLoading={busy === 'approve'} onClick={() => act('approve', () => call('client.approve', { optionId: choice }))}>
            {picked ? 'Approve this option' : 'Choose an option above'}
          </Button>
          {!declining ? (
            <Button appearance="subtle" shouldFitContainer onClick={() => setDeclining(true)}>
              None of these work for us
            </Button>
          ) : (
            <div className="cv-decline">
              <label htmlFor="cv-note">Tell your agency why (optional)</label>
              <textarea id="cv-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="cv-row">
                <Button appearance="subtle" onClick={() => setDeclining(false)}>
                  Back
                </Button>
                <Button isLoading={busy === 'decline'} onClick={() => act('decline', () => call('client.decline', { note }))}>
                  Send to your agency
                </Button>
              </div>
            </div>
          )}
          <p className="cv-soft">Approving makes this change part of your contract.</p>
        </div>
      ) : (
        <p className="cv-soft">{view.approverNames ? `${view.approverNames} makes this choice.` : 'Your approver makes this choice.'}</p>
      )}
    </div>
  );
}

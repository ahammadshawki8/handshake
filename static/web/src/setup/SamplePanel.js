import React, { useState } from 'react';
import Button from '@atlaskit/button/new';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import CheckCircleIcon from '@atlaskit/icon/core/check-circle';
import StatusErrorIcon from '@atlaskit/icon/core/status-error';
import { call } from '../api';
import { Btn } from '../ui';
import { projectUrl, tradeBoardUrl, issueUrl, openNew } from '../links';

// "Try with sample data": runs each step in turn so the admin sees real progress, and a failed
// step can be resumed (every step is idempotent on the server).
export default function SamplePanel({ context, status, onChanged }) {
  const [state, setState] = useState(status?.state || null);
  const [running, setRunning] = useState(null);
  const [failed, setFailed] = useState(null); // { step, message }
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removed, setRemoved] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(null);

  const steps = status?.steps || [];
  const doneSteps = state?.steps || {};
  const allDone = steps.length > 0 && steps.every((s) => doneSteps[s.id]);
  const started = steps.some((s) => doneSteps[s.id]);

  async function runAll() {
    setFailed(null);
    setRemoved(null);
    let current = state;
    for (const s of steps) {
      if (current?.steps?.[s.id]) continue;
      setRunning(s.id);
      try {
        const res = await call('sample.step', { step: s.id });
        current = res.state;
        setState(current);
      } catch (e) {
        setFailed({ step: s.id, message: e.message });
        setRunning(null);
        return;
      }
    }
    setRunning(null);
    onChanged();
  }

  async function remove() {
    setRemoving(true);
    try {
      const res = await call('sample.remove');
      setRemoved(res.removed);
      setState(null);
      setConfirmRemove(false);
      onChanged();
    } catch (e) {
      setFailed({ step: 'remove', message: e.message });
    } finally {
      setRemoving(false);
    }
  }

  async function reset() {
    setResetting(true);
    setFailed(null);
    try {
      const res = await call('sample.reset');
      setResetDone(res);
      setState((s) => ({ ...s, requestKey: res.requestKey }));
      onChanged();
    } catch (e) {
      setFailed({ step: 'reset', message: e.message });
    } finally {
      setResetting(false);
    }
  }

  const icon = (id) => {
    if (running === id) return <Spinner size="small" label="Working" />;
    if (failed?.step === id) return <StatusErrorIcon label="Failed" color="var(--hs-blocked)" />;
    if (doneSteps[id]) return <CheckCircleIcon label="Done" color="var(--hs-agreed-bold)" />;
    return <span className="dot" style={{ width: 8, height: 8 }} aria-hidden />;
  };

  return (
    <section className="step" aria-label="Sample data">
      <div className="spread">
        <div>
          <h2 className="section">Northwind Bakery sample</h2>
          <div className="step-summary">
            A USD 3,000 fixed-price website with 13 tasks. Sam from Northwind asks for multilingual support; you play Olivia, the client
            approver.
          </div>
        </div>
        {!allDone && (
          <Btn onClick={runAll} loading={Boolean(running)}>
            {started ? 'Continue setup' : 'Create sample data'}
          </Btn>
        )}
      </div>

      {allDone && (
        <div className="ready">
          <div className="ready-text">
            <span className="ready-k">The sample is ready</span>
            <b>Next: open the Trade Board</b>
            <span className="subtle">Sam's request {state.requestKey} is waiting. You size it, Handshake finds the fair trades, and you send them to Olivia.</span>
          </div>
          <div className="ready-actions">
            <Btn onClick={openNew(tradeBoardUrl(context, state.projectKey))}>Open the Trade Board</Btn>
            <Btn kind="secondary" loading={resetting} onClick={reset}>
              Reset the sample
            </Btn>
          </div>
          {resetDone && <p className="note ready-note">Reset done: {resetDone.done.length} changes, fresh request {resetDone.requestKey}.</p>}
        </div>
      )}

      {allDone ? (
        <details className="steps-done">
          <summary>{steps.length} of {steps.length} setup steps done</summary>
          <ol className="checklist">
            {steps.map((s) => (
              <li key={s.id}>
                <span className="state">{icon(s.id)}</span>
                <span>{s.label}</span>
              </li>
            ))}
          </ol>
        </details>
      ) : (
        <ol className="checklist">
          {steps.map((s) => (
            <li key={s.id} className={failed?.step === s.id ? 'err' : doneSteps[s.id] || running === s.id ? '' : 'todo'}>
              <span className="state">{icon(s.id)}</span>
              <span>{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      {failed && (
        <SectionMessage appearance="error" title="A step did not finish">
          <p>{failed.message}</p>
          <p>Fix the cause if one is named, then press Continue setup. Finished steps are not repeated.</p>
        </SectionMessage>
      )}

      {state?.contractSkipped && <p className="note">{state.contractSkipped}</p>}

      {allDone && (
        <div className="links">
          <a href={projectUrl(context, state.projectKey)} onClick={openNew(projectUrl(context, state.projectKey))}>
            Project {state.projectKey} in Jira
          </a>
          {state.requestKey && (
            <a href={issueUrl(context, state.requestKey)} onClick={openNew(issueUrl(context, state.requestKey))}>
              Sam's request {state.requestKey}
            </a>
          )}
        </div>
      )}

      {removed && <p className="note">Removed: {removed.length ? removed.join(', ') : 'nothing was left to remove'}. Jira and Confluence keep them in the trash for a while.</p>}

      {started && !running && (
        <div className="row end">
          {confirmRemove ? (
            <div className="confirm">
              <span>Remove the sample projects, desk and contract space?</span>
              <Button appearance="danger" onClick={remove} isLoading={removing}>
                Remove
              </Button>
              <Button appearance="subtle" onClick={() => setConfirmRemove(false)}>
                Keep
              </Button>
            </div>
          ) : (
            <Button appearance="subtle" onClick={() => setConfirmRemove(true)}>
              Remove sample data
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

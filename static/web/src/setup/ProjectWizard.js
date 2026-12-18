import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Button from '@atlaskit/button/new';
import Textfield from '@atlaskit/textfield';
import Select from '@atlaskit/select';
import { Checkbox } from '@atlaskit/checkbox';
import { RadioGroup } from '@atlaskit/radio';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import CheckMarkIcon from '@atlaskit/icon/core/check-mark';
import { call } from '../api';
import { openNew, tradeBoardUrl } from '../links';

const usd = (n) => `USD ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const h = (n) => `${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} h`;
const STATUS_APPEARANCE = { new: 'default', indeterminate: 'inprogress', done: 'success' };

function Step({ n, title, done, locked, summary, children }) {
  return (
    <section className={`step ${locked ? 'locked' : ''}`} aria-disabled={locked || undefined}>
      <div className="step-head">
        <span className={`dot ${done ? 'done' : ''}`}>{done ? <CheckMarkIcon label="Done" color="currentColor" size="small" /> : n}</span>
        <div className="grow">
          <h2 className="section">{title}</h2>
          {summary && <div className="step-summary">{summary}</div>}
        </div>
      </div>
      {!locked && children}
    </section>
  );
}

function ErrorNote({ error }) {
  if (!error) return null;
  return (
    <SectionMessage appearance="error">
      <p>{error}</p>
    </SectionMessage>
  );
}

// "Use with my project" (Plan.md F1): the real onboarding, one step card at a time.
export default function ProjectWizard({ context, initialKey, onChanged }) {
  const [projects, setProjects] = useState(null);
  const [projectKey, setProjectKey] = useState(initialKey);
  const [scope, setScope] = useState(null); // { config, items, summary, baseline }
  const [busy, setBusy] = useState(null);
  const [errors, setErrors] = useState({});

  const config = scope?.config || null;
  const steps = config?.steps || {};

  const run = async (name, fn) => {
    setBusy(name);
    setErrors((e) => ({ ...e, [name]: null }));
    try {
      await fn();
    } catch (e) {
      setErrors((x) => ({ ...x, [name]: e.message }));
    } finally {
      setBusy(null);
    }
  };

  const loadScope = useCallback(async (key) => {
    if (!key) return;
    setScope(null);
    try {
      setScope(await call('setup.scope', { projectKey: key }));
    } catch (e) {
      setErrors((x) => ({ ...x, project: e.message }));
    }
  }, []);

  useEffect(() => {
    call('setup.projects')
      .then(setProjects)
      .catch((e) => setErrors((x) => ({ ...x, project: e.message })));
  }, []);

  useEffect(() => {
    loadScope(projectKey);
  }, [projectKey, loadScope]);

  const refresh = async () => {
    await loadScope(projectKey);
    onChanged();
  };

  const projectOptions = (projects || []).map((p) => ({ label: `${p.name} (${p.key})`, value: p.key }));

  return (
    <div className="stack">
      <Step n={1} title="Client project" done={Boolean(projectKey && scope)} summary={config?.projectName || 'The Jira project you deliver for this client.'}>
        <Select
          inputId="hs-project"
          aria-label="Client project"
          placeholder={projects ? 'Choose a project' : 'Loading projects'}
          isLoading={!projects}
          options={projectOptions}
          value={projectOptions.find((o) => o.value === projectKey) || null}
          onChange={(o) => setProjectKey(o?.value || null)}
        />
        <ErrorNote error={errors.project} />
        {projectKey && !scope && !errors.project && <Spinner size="medium" label="Reading the project" />}
      </Step>

      {projectKey && scope && (
        <>
          <DealStep config={config} projectKey={projectKey} busy={busy} errors={errors} run={run} refresh={refresh} />
          <ScopeStep scope={scope} projectKey={projectKey} busy={busy} errors={errors} run={run} refresh={refresh} locked={!steps.connect} />
          <DeskStep config={config} projectKey={projectKey} busy={busy} errors={errors} run={run} refresh={refresh} locked={!steps.connect} context={context} />
          <PeopleStep config={config} projectKey={projectKey} busy={busy} errors={errors} run={run} refresh={refresh} locked={!config?.desk?.requestTypeId} />
          <ContractStep config={config} projectKey={projectKey} busy={busy} errors={errors} run={run} refresh={refresh} locked={!steps.connect} />
          <LockStep scope={scope} projectKey={projectKey} busy={busy} errors={errors} run={run} refresh={refresh} context={context} />
        </>
      )}
    </div>
  );
}

function DealStep({ config, projectKey, busy, errors, run, refresh }) {
  const [price, setPrice] = useState(config?.price ?? '');
  const [rate, setRate] = useState(config?.rate ?? '');
  const done = Boolean(config?.steps?.connect);
  const budgetH = price > 0 && rate > 0 ? price / rate : null;
  return (
    <Step
      n={2}
      title="The deal"
      done={done}
      summary={done ? `${usd(config.price)} fixed at ${usd(config.rate)} per hour, ${h(config.price / config.rate)} of work.` : 'Fixed price and the hourly rate for extra work. The client never sees the rate.'}
    >
      <div className="grid2">
        <label className="field" htmlFor="hs-price">
          Fixed price (USD)
          <Textfield id="hs-price" type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="field" htmlFor="hs-rate">
          Hourly rate (USD)
          <Textfield id="hs-rate" type="number" min={1} value={rate} onChange={(e) => setRate(e.target.value)} />
        </label>
      </div>
      <div className="spread">
        <span className="note">{budgetH ? `That pays for ${h(budgetH)} of work.` : ' '}</span>
        <Button
          appearance="primary"
          isLoading={busy === 'deal'}
          onClick={() =>
            run('deal', async () => {
              await call('setup.connect', { projectKey, price: Number(price), rate: Number(rate) });
              await refresh();
            })
          }
        >
          Save the deal
        </Button>
      </div>
      <ErrorNote error={errors.deal} />
    </Step>
  );
}

function FitBar({ items, budgetH }) {
  const req = items.filter((i) => !i.optional).reduce((s, i) => s + (i.estimateH || 0), 0);
  const opt = items.filter((i) => i.optional).reduce((s, i) => s + (i.estimateH || 0), 0);
  const total = Math.max(req + opt, budgetH || 0, 1);
  const over = budgetH ? Math.max(0, req + opt - budgetH) : 0;
  return (
    <div className="fit" aria-label="Scope against budget">
      <div className="fit-track">
        <div className="fit-req" style={{ width: `${(req / total) * 100}%` }} />
        <div className="fit-opt" style={{ width: `${((opt - over) / total) * 100}%` }} />
        {over > 0 && <div className="fit-over" style={{ width: `${(over / total) * 100}%` }} />}
      </div>
      <div className="fit-legend">
        <span>
          <i className="fit-req" />
          Required {h(req)}
        </span>
        <span>
          <i className="fit-opt" />
          Optional {h(opt)}
        </span>
        {budgetH ? <span>Budget {h(budgetH)}</span> : null}
        {over > 0 ? <span className="missing">{h(over)} over budget</span> : null}
      </div>
    </div>
  );
}

function ScopeStep({ scope, projectKey, busy, errors, run, refresh, locked }) {
  const { items, summary, config } = scope;
  const original = useMemo(() => Object.fromEntries(items.map((i) => [i.key, i.optional])), [items]);
  const [optional, setOptional] = useState(original);
  useEffect(() => setOptional(original), [original]);

  const changed = items.filter((i) => optional[i.key] !== original[i.key]);
  const titleOf = Object.fromEntries(items.map((i) => [i.key, i.summary]));
  const view = items.map((i) => ({ ...i, optional: optional[i.key] }));

  return (
    <Step
      n={3}
      title="Approved scope"
      locked={locked}
      done={summary.count > 0 && summary.missingEstimates.length === 0}
      summary={`${summary.count} tasks, ${h(summary.totalH)} estimated, ${summary.optionalCount} optional. Optional tasks that have not started can be traded.`}
    >
      {config?.price > 0 && <FitBar items={view} budgetH={config.price / config.rate} />}
      {summary.missingEstimates.length > 0 && (
        <SectionMessage appearance="warning" title="Some tasks have no estimate">
          <p>Add an original estimate in Jira to {summary.missingEstimates.join(', ')}. Handshake only trades what is estimated.</p>
        </SectionMessage>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table className="scope">
          <thead>
            <tr>
              <th>Optional</th>
              <th>Task</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Estimate</th>
            </tr>
          </thead>
          <tbody>
            {view.map((i) => (
              <tr key={i.key}>
                <td>
                  <Checkbox
                    isChecked={Boolean(i.optional)}
                    onChange={(e) => setOptional((o) => ({ ...o, [i.key]: e.target.checked }))}
                    label={<span className="visually-hidden">Optional</span>}
                    aria-label={`Mark ${i.summary} optional`}
                  />
                </td>
                <td>
                  <span className="key">{i.key}</span> {i.summary}
                  {i.dependsOn.length > 0 && <div className="chain">Needs {i.dependsOn.map((k) => titleOf[k] || k).join(', ')}</div>}
                </td>
                <td>
                  <Lozenge appearance={STATUS_APPEARANCE[i.statusCategory] || 'default'}>{i.status}</Lozenge>
                </td>
                <td className="num">{i.estimateH === null ? <span className="missing">Missing</span> : h(i.estimateH)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="spread">
        <Button
          appearance="subtle"
          onClick={() => setOptional((o) => ({ ...o, ...Object.fromEntries(items.filter((i) => i.priority === 'Low' || i.priority === 'Lowest').map((i) => [i.key, true])) }))}
        >
          Mark Low priority as optional
        </Button>
        <Button
          appearance="primary"
          isDisabled={changed.length === 0}
          isLoading={busy === 'scope'}
          onClick={() =>
            run('scope', async () => {
              const on = changed.filter((i) => optional[i.key]).map((i) => i.key);
              const off = changed.filter((i) => !optional[i.key]).map((i) => i.key);
              if (on.length) await call('setup.setOptional', { projectKey, issueKeys: on, optional: true });
              if (off.length) await call('setup.setOptional', { projectKey, issueKeys: off, optional: false });
              await refresh();
            })
          }
        >
          {changed.length ? `Save ${changed.length} change${changed.length > 1 ? 's' : ''}` : 'Saved'}
        </Button>
      </div>
      <p className="note">Optional is the Jira label "{config?.optionalLabel || 'scope-optional'}", so your team can also set it in Jira. Dependencies come from "blocks" links.</p>
      <ErrorNote error={errors.scope} />
    </Step>
  );
}

function DeskStep({ config, projectKey, busy, errors, run, refresh, locked }) {
  const [mode, setMode] = useState('create');
  const [desks, setDesks] = useState(null);
  const [deskId, setDeskId] = useState(null);
  const desk = config?.desk;
  const ready = Boolean(desk?.requestTypeId);

  useEffect(() => {
    if (mode === 'existing' && !desks) call('setup.desks').then(setDesks).catch(() => setDesks([]));
  }, [mode, desks]);

  const finish = async () => {
    await call('setup.requestType', { projectKey });
    await refresh();
  };

  return (
    <Step
      n={4}
      title="Client requests desk"
      locked={locked}
      done={ready}
      summary={ready ? `Desk ${desk.projectKey}, request type "Ask for a change" on a native approval.` : 'Where the client asks for changes and approves options, in the Jira Service Management portal.'}
    >
      {ready ? (
        <>
          <div className="links">
            <a href={desk.portalUrl} onClick={openNew(desk.portalUrl)}>
              Open the client portal
            </a>
          </div>
          {desk.createdByHandshake && (
            <SectionMessage appearance="information" title="One step Jira keeps for admins">
              <p>
                Apps cannot place request types on the portal menu. To let clients raise requests themselves, open the request types and drag
                "Ask for a change" into a portal group, and add the Description field to its form. Requests you raise for a client work
                without it.
              </p>
              <div className="links" style={{ marginTop: 8 }}>
                <a href={desk.requestTypesSettingsUrl} onClick={openNew(desk.requestTypesSettingsUrl)}>
                  Open request types
                </a>
              </div>
            </SectionMessage>
          )}
        </>
      ) : desk?.projectKey ? (
        <div className="spread">
          <span className="note">Desk {desk.projectKey} exists. Add the request type to finish.</span>
          <Button appearance="primary" isLoading={busy === 'desk'} onClick={() => run('desk', finish)}>
            Finish desk setup
          </Button>
        </div>
      ) : (
        <>
          <RadioGroup
            name="hs-desk-mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            options={[
              { name: 'hs-desk-mode', value: 'create', label: 'Create a desk for this client (recommended)' },
              { name: 'hs-desk-mode', value: 'existing', label: 'Use a desk I already have' },
            ]}
          />
          {mode === 'existing' && (
            <Select
              inputId="hs-desk"
              aria-label="Existing desk"
              isLoading={!desks}
              placeholder="Choose a desk"
              options={(desks || []).map((d) => ({ label: `${d.name} (${d.projectKey})${d.supportsApproval ? '' : ', no approval workflow'}`, value: d.id, isDisabled: !d.supportsApproval }))}
              onChange={(o) => setDeskId(o?.value || null)}
            />
          )}
          <div className="row end">
            <Button
              appearance="primary"
              isLoading={busy === 'desk'}
              isDisabled={mode === 'existing' && !deskId}
              onClick={() =>
                run('desk', async () => {
                  if (mode === 'create') await call('setup.createDesk', { projectKey });
                  else await call('setup.useDesk', { projectKey, deskId });
                  await finish();
                })
              }
            >
              {mode === 'create' ? 'Create the desk' : 'Use this desk'}
            </Button>
          </div>
        </>
      )}
      <ErrorNote error={errors.desk} />
    </Step>
  );
}

function PeopleStep({ config, projectKey, busy, errors, run, refresh, locked }) {
  const current = config?.approvers?.[0];
  const [mode, setMode] = useState('email');
  const [approver, setApprover] = useState({ email: '', name: '' });
  const [requesters, setRequesters] = useState(config?.requesters?.length ? config.requesters.map((r) => ({ email: r.email || '', name: r.displayName || '' })) : [{ email: '', name: '' }]);
  const done = Boolean(config?.steps?.people);

  const setReq = (i, patch) => setRequesters((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <Step
      n={5}
      title="Client people"
      locked={locked}
      done={done}
      summary={
        done
          ? `${current?.displayName} approves. ${config.requesters.length ? `${config.requesters.map((r) => r.displayName).join(', ')} can ask.` : ''}`
          : 'Who asks for changes, and who approves them for the client. Jira does not let anyone approve their own request, so these are different people.'
      }
    >
      <div className="stack">
        <b>Approver, usually the client's budget owner</b>
        <RadioGroup
          name="hs-approver-mode"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          options={[
            { name: 'hs-approver-mode', value: 'email', label: 'A client email' },
            { name: 'hs-approver-mode', value: 'me', label: 'Me, to test the client side myself' },
          ]}
        />
        {mode === 'email' && (
          <div className="grid2">
            <label className="field" htmlFor="hs-approver-name">
              Name
              <Textfield id="hs-approver-name" value={approver.name} onChange={(e) => setApprover({ ...approver, name: e.target.value })} />
            </label>
            <label className="field" htmlFor="hs-approver-email">
              Email
              <Textfield id="hs-approver-email" type="email" value={approver.email} onChange={(e) => setApprover({ ...approver, email: e.target.value })} />
            </label>
          </div>
        )}
        <b>Requesters, the client people who ask for changes</b>
        {requesters.map((r, i) => (
          <div className="grid2" key={i}>
            <label className="field" htmlFor={`hs-req-name-${i}`}>
              Name
              <Textfield id={`hs-req-name-${i}`} value={r.name} onChange={(e) => setReq(i, { name: e.target.value })} />
            </label>
            <label className="field" htmlFor={`hs-req-email-${i}`}>
              Email
              <Textfield id={`hs-req-email-${i}`} type="email" value={r.email} onChange={(e) => setReq(i, { email: e.target.value })} />
            </label>
          </div>
        ))}
        <div className="spread">
          <Button appearance="subtle" onClick={() => setRequesters((rs) => [...rs, { email: '', name: '' }])}>
            Add another requester
          </Button>
          <Button
            appearance="primary"
            isLoading={busy === 'people'}
            onClick={() =>
              run('people', async () => {
                await call('setup.people', {
                  projectKey,
                  approver: mode === 'me' ? { mode: 'me' } : { mode: 'email', email: approver.email, name: approver.name },
                  requesters: requesters.filter((r) => r.email.trim()),
                });
                await refresh();
              })
            }
          >
            Save client people
          </Button>
        </div>
        <p className="note">New people get a portal account from Jira Service Management. They need no Jira licence.</p>
      </div>
      <ErrorNote error={errors.people} />
    </Step>
  );
}

function ContractStep({ config, projectKey, busy, errors, run, refresh, locked }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const contract = config?.contract;
  const done = Boolean(config?.steps?.contract);

  return (
    <Step
      n={6}
      title="Contract page (optional)"
      locked={locked}
      done={done}
      summary={contract ? `Linked: ${contract.title}. Scope Broker quotes it and change agreements are filed under it.` : done ? 'Skipped. You can link it later.' : 'Link the Confluence page with the contract so Scope Broker can quote its clauses.'}
    >
      <div className="row">
        <div style={{ flex: 1, minWidth: 200 }}>
          <Textfield aria-label="Search Confluence pages" placeholder="Search pages by title" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Button isLoading={busy === 'search'} onClick={() => run('search', async () => setResults(await call('setup.searchPages', { query })))}>
          Search
        </Button>
        {!contract && (
          <Button appearance="subtle" isLoading={busy === 'contract'} onClick={() => run('contract', async () => { await call('setup.linkContract', { projectKey, pageId: null }); await refresh(); })}>
            Skip
          </Button>
        )}
      </div>
      {results && (
        <div className="stack">
          {results.length === 0 && <span className="note">No pages found.</span>}
          {results.map((p) => (
            <div className="spread" key={p.pageId}>
              <span>
                {p.title} <span className="subtlest">{p.space}</span>
              </span>
              <Button
                appearance="subtle"
                isLoading={busy === `link-${p.pageId}`}
                onClick={() => run(`link-${p.pageId}`, async () => { await call('setup.linkContract', { projectKey, pageId: p.pageId }); setResults(null); await refresh(); })}
              >
                Link
              </Button>
            </div>
          ))}
        </div>
      )}
      <ErrorNote error={errors.contract || errors.search} />
    </Step>
  );
}

function LockStep({ scope, projectKey, busy, errors, run, refresh, context }) {
  const { config, summary, baseline } = scope;
  const steps = config?.steps || {};
  const blockers = [
    !steps.connect && 'save the deal',
    !config?.desk?.requestTypeId && 'set up the client desk',
    !steps.people && 'add the client people',
    summary.missingEstimates.length > 0 && 'estimate every task',
  ].filter(Boolean);

  return (
    <Step
      n={7}
      title="Lock the approved scope"
      done={Boolean(baseline)}
      summary={
        baseline
          ? `Version ${baseline.version} locked on ${new Date(baseline.createdAt).toLocaleString()}. Every trade is checked against it.`
          : 'Saves what the client agreed to. Trades are measured against it, and an approval is refused if the plan moved since.'
      }
    >
      {blockers.length > 0 && <p className="note">Before locking: {blockers.join(', ')}.</p>}
      <div className="spread">
        {baseline ? (
          <div className="links">
            <a href={tradeBoardUrl(context, projectKey)} onClick={openNew(tradeBoardUrl(context, projectKey))}>
              Open the Trade Board
            </a>
          </div>
        ) : (
          <span />
        )}
        <Button
          appearance={baseline ? 'default' : 'primary'}
          isDisabled={blockers.length > 0}
          isLoading={busy === 'lock'}
          onClick={() =>
            run('lock', async () => {
              await call('setup.lock', { projectKey });
              await refresh();
            })
          }
        >
          {baseline ? 'Lock again as a new version' : 'Lock approved scope'}
        </Button>
      </div>
      <ErrorNote error={errors.lock} />
    </Step>
  );
}

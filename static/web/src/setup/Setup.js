import React, { useCallback, useEffect, useState } from 'react';
import Button from '@atlaskit/button/new';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import { call } from '../api';
import SamplePanel from './SamplePanel';
import ProjectWizard from './ProjectWizard';
import { PageHeader } from '../ui';

// Setup (jira:adminPage). Two paths into the same onboarding steps (Plan.md F1):
// "Use with my project" is the real product, "Try with sample data" fills a demo site in one click.
export default function Setup({ context }) {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState(null);
  const [path, setPath] = useState(null); // 'project' | 'sample'
  const [editKey, setEditKey] = useState(null);

  const load = useCallback(async () => {
    try {
      const o = await call('setup.overview');
      setOverview(o);
      // Pick up where the admin left off: if the sample exists and no real project is connected, open it.
      setPath((p) => p || (o.sample?.state && !(o.configs || []).some((c) => !c.sample) ? 'sample' : null));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!overview && !error) {
    return (
      <div className="center">
        <Spinner size="large" label="Loading setup" />
      </div>
    );
  }

  const configs = (overview?.configs || []).filter((c) => !c.sample);
  const open = (p, key = null) => {
    setPath(p);
    setEditKey(key);
  };

  return (
    <main className="page">
      <PageHeader
        title="Setup"
        line="Connect a fixed-price client project. When the client asks for more, Handshake finds fair trades, the client approves one on their phone, and the Jira plan and the contract update themselves."
      />

      {error && (
        <div style={{ marginBottom: 16 }}>
          <SectionMessage appearance="error" title="Setup could not load">
            <p>{error}</p>
          </SectionMessage>
        </div>
      )}

      {configs.length > 0 && (
        <section className="connected" aria-label="Connected projects">
          <h2 className="section">Connected projects</h2>
          {configs.map((c) => (
            <div className="project-row" key={c.projectKey}>
              <div>
                <b>{c.projectName}</b> <span className="subtlest">{c.projectKey}</span>
                <div className="meta">
                  USD {Number(c.price).toLocaleString('en-US')} fixed at USD {c.rate}/h
                  {c.desk?.projectKey ? ` · client desk ${c.desk.projectKey}` : ''}
                  {c.approvers?.[0] ? ` · approver ${c.approvers[0].displayName}` : ''}
                </div>
              </div>
              <div className="row">
                {c.baselineVersion ? <Lozenge appearance="success">Scope locked v{c.baselineVersion}</Lozenge> : <Lozenge appearance="moved">Setup not finished</Lozenge>}
                <Button appearance="subtle" onClick={() => open('project', c.projectKey)}>
                  Open
                </Button>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="choices" role="group" aria-label="How do you want to start">
        <button type="button" className={`choice ${path === 'project' ? 'on' : ''}`} onClick={() => open('project')}>
          <span className="choice-k">For real work</span>
          <b>Use with my project</b>
          <span className="subtle">Pick a Jira project you already run for a client. About five minutes.</span>
        </button>
        <button type="button" className={`choice ${path === 'sample' ? 'on' : ''}`} onClick={() => open('sample')}>
          <span className="choice-k">{overview?.sample?.state ? 'Sample ready' : 'Two minutes'}</span>
          <b>Try with sample data</b>
          <span className="subtle">A ready Northwind Bakery project to test the full journey. Removable in one click.</span>
        </button>
      </div>

      {path === 'project' && <ProjectWizard key={editKey || 'new'} context={context} initialKey={editKey} onChanged={load} />}
      {path === 'sample' && <SamplePanel context={context} status={overview?.sample} onChanged={load} />}
    </main>
  );
}

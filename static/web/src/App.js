import React, { useEffect, useState } from 'react';
import { view } from '@forge/bridge';
import Spinner from '@atlaskit/spinner';
import Setup from './setup/Setup';

// One Custom UI app serves every Handshake surface. Route on the module key.
const COMING = {
  'handshake-trade-board': 'The Trade Board arrives with F3 and F4.',
  'handshake-scope-panel': 'Scope status arrives with F13.',
  'handshake-client-view': 'Your options will appear here.',
};

export default function App() {
  const [ctx, setCtx] = useState(null);

  useEffect(() => {
    view.getContext().then(setCtx);
  }, []);

  if (!ctx) {
    return (
      <div className="center">
        <Spinner size="large" label="Loading Handshake" />
      </div>
    );
  }
  if (ctx.moduleKey === 'handshake-admin') return <Setup context={ctx} />;
  return (
    <main className="page">
      <p className="subtle">{COMING[ctx.moduleKey] || 'Handshake'}</p>
    </main>
  );
}

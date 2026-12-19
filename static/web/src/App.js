import React, { useEffect, useState } from 'react';
import { view } from '@forge/bridge';
import Spinner from '@atlaskit/spinner';
import Setup from './setup/Setup';
import TradeBoard from './board/TradeBoard';
import ClientView from './client/ClientView';
import ScopePanel from './panel/ScopePanel';
import ScopeHealth from './gadget/ScopeHealth';

// One Custom UI app serves every Handshake surface. Route on the module key.
const COMING = {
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
  if (ctx.moduleKey === 'handshake-trade-board') return <TradeBoard context={ctx} />;
  if (ctx.moduleKey === 'handshake-client-view') return <ClientView />;
  if (ctx.moduleKey === 'handshake-scope-panel') return <ScopePanel />;
  if (ctx.moduleKey === 'handshake-scope-health') return <ScopeHealth context={ctx} />;
  return (
    <main className="page">
      <p className="subtle">{COMING[ctx.moduleKey] || 'Handshake'}</p>
    </main>
  );
}

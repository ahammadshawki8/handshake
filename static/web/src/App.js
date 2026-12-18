import React, { useEffect, useState } from 'react';
import { invoke, view } from '@forge/bridge';

// One Custom UI app serves every Handshake surface. Route on the module key.
const SURFACES = {
  'handshake-trade-board': 'Trade Board',
  'handshake-scope-panel': 'Scope status',
  'handshake-admin': 'Setup',
  'handshake-client-view': 'Scope options',
};

function App() {
  const [moduleKey, setModuleKey] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    view.getContext().then((ctx) => setModuleKey(ctx.moduleKey));
    invoke('ping').then(setStatus).catch((e) => setStatus({ ok: false, message: String(e) }));
  }, []);

  return (
    <main style={{ padding: 24, fontFamily: 'inherit' }}>
      <h2 style={{ margin: 0 }}>Handshake: {SURFACES[moduleKey] || 'Loading'}</h2>
      <p style={{ color: '#44546F' }}>{status ? status.message : 'Connecting...'}</p>
    </main>
  );
}

export default App;

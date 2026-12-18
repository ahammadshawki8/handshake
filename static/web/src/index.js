import React from 'react';
import { createRoot } from 'react-dom/client';
import { view } from '@forge/bridge';
import App from './App';

import '@atlaskit/css-reset';
import './styles.css';

// Follow the host's light or dark theme through Atlaskit design tokens.
view.theme.enable().catch(() => {});

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

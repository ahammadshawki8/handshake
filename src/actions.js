// Phase 1 stubs for Rovo and MCP actions (Plan.md feature F8). Inputs are model-filled: never trust them for auth.

const notReady = (name) => ({ status: 'not-ready', message: `${name} will be available after Phase 2.` });

export const getScopeBaseline = async () => notReady('get-scope-baseline');
export const findTrades = async () => notReady('find-trades');
export const explainTrade = async () => notReady('explain-trade');
export const createChangeRequest = async () => notReady('create-change-request');

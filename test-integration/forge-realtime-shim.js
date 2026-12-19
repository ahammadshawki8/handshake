// Stand-in for @forge/realtime in the integration run: live updates are a no-op outside Forge.
export const signRealtimeToken = async () => ({ token: null, expiresAt: null });
export const publishGlobal = async () => ({ eventId: null, eventTimestamp: null });

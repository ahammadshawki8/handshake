import { publishGlobal, signRealtimeToken } from '@forge/realtime';

// Live updates (Forge Realtime). Proposals and deals change in resolvers, in the issue trigger and in the queue
// consumer, and the last two have no UI context, so Handshake uses global channels secured with signed tokens:
// only a resolver that has checked the viewer hands out a subscribe token, and only the backend can publish.
// Events carry no business data, just "this request changed": the screens reload what the viewer may see.

export const boardChannel = (projectKey) => `handshake-board-${projectKey}`;
export const requestChannel = (requestKey) => `handshake-request-${requestKey}`;

export async function subscribeToken(channel) {
  try {
    const { token } = await signRealtimeToken(channel, {}, ['subscribe']);
    return token ? { channel, token } : null;
  } catch (e) {
    console.warn('Handshake realtime: no subscribe token', e?.message);
    return null; // the screens fall back to polling
  }
}

async function publishTo(channel, payload) {
  const { token } = await signRealtimeToken(channel, {}, ['publish']);
  if (!token) return;
  await publishGlobal(channel, payload, { token });
}

// Never let a live update break the write it reports on.
export async function notifyChange({ projectKey, requestKey, status }) {
  if (!requestKey) return;
  const payload = { requestKey, status: status || null, at: Date.now() };
  const channels = [requestChannel(requestKey), projectKey ? boardChannel(projectKey) : null].filter(Boolean);
  await Promise.all(channels.map((c) => publishTo(c, payload).catch((e) => console.warn('Handshake realtime: publish failed', c, e?.message))));
}

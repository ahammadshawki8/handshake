import { useEffect, useRef, useState } from 'react';
import { realtime } from '@forge/bridge';
import { call } from './api';

// Subscribe to a Handshake live channel (Forge Realtime). The resolver checks the viewer and hands out a
// subscribe-only token; the backend publishes whenever a proposal or deal changes. Returns true while connected,
// so screens can fall back to slow polling when Realtime is not available.
export function useLive(tokenResolver, onEvent) {
  const [connected, setConnected] = useState(false);
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    let sub = null;
    let alive = true;
    (async () => {
      try {
        const grant = await call(tokenResolver);
        if (!alive || !grant?.token) return;
        sub = await realtime.subscribeGlobal(
          grant.channel,
          (payload) => {
            let p = payload;
            if (typeof p === 'string') {
              try {
                p = JSON.parse(p);
              } catch {
                p = {};
              }
            }
            handler.current(p || {});
          },
          { token: grant.token },
        );
        if (alive) setConnected(true);
        else sub.unsubscribe();
      } catch {
        if (alive) setConnected(false);
      }
    })();
    return () => {
      alive = false;
      if (sub) sub.unsubscribe();
    };
  }, [tokenResolver]);

  return connected;
}

// Re-render every 30 seconds so "2 min ago" stays true everywhere on screen.
export function useClock(ms = 30000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

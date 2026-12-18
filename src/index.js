import Resolver from '@forge/resolver';

const resolver = new Resolver();

// Phase 1 stub. Ashfaq replaces this with the baseline, solver and proposal services (Plan.md section 11).
resolver.define('ping', ({ context }) => ({
  ok: true,
  moduleKey: context.moduleKey,
  message: 'Handshake is installed. The build starts in Phase 2.',
}));

export const handler = resolver.getDefinitions();

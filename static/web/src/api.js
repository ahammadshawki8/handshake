import { invoke } from '@forge/bridge';

// Call a resolver. Resolvers answer { ok, data } or { ok: false, error }; this turns the second into a thrown Error.
export async function call(name, payload = {}) {
  const res = await invoke(name, payload);
  if (res && res.ok === false) {
    const err = new Error(res.error || 'Something went wrong.');
    err.status = res.status;
    throw err;
  }
  return res && 'data' in res ? res.data : res;
}

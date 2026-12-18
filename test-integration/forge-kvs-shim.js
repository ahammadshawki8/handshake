// In-memory stand-in for @forge/kvs with the subset Handshake uses.
const data = new Map();

const WhereConditions = { beginsWith: (prefix) => ({ prefix }) };

function query() {
  let prefix = '';
  let limit = 50;
  const q = {
    where: (_field, cond) => ((prefix = cond.prefix), q),
    limit: (n) => ((limit = n), q),
    cursor: () => q,
    getMany: async () => ({
      results: [...data.entries()].filter(([k]) => k.startsWith(prefix)).slice(0, limit).map(([key, value]) => ({ key, value })),
      nextCursor: undefined,
    }),
  };
  return q;
}

const kvs = {
  get: async (k) => (data.has(k) ? structuredClone(data.get(k)) : undefined),
  set: async (k, v) => void data.set(k, structuredClone(v)),
  delete: async (k) => void data.delete(k),
  query,
};

module.exports = { kvs, WhereConditions, __data: data };

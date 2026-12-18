// Stand-in for @forge/api when running the real setup code from Node against a dev site.
// Both asUser and asApp use the API token in forge.env (the site admin), so permissions match a site admin.
const { readFileSync } = require('node:fs');
const path = require('node:path');

const env = Object.fromEntries(
  readFileSync(path.join(__dirname, '..', 'forge.env'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);
const SITE = process.env.HS_SITE || 'https://one-atlas-z4z7v.atlassian.net';
const auth = 'Basic ' + Buffer.from(`${env.FORGE_EMAIL}:${env.FORGE_API_TOKEN}`).toString('base64');

const request = (p, init = {}) => fetch(SITE + p, { ...init, headers: { ...(init.headers || {}), Authorization: auth } });
const client = { requestJira: request, requestConfluence: request };

const route = (strings, ...values) => strings.reduce((out, s, i) => out + s + (i < values.length ? encodeURIComponent(String(values[i])) : ''), '');

module.exports = { __esModule: true, default: { asUser: () => client, asApp: () => client }, route, SITE };

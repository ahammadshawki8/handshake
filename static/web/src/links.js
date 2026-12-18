import { router } from '@forge/bridge';

// localId looks like ari:cloud:ecosystem::extension/<appId>/<environmentId>/static/<moduleKey>
function appAndEnv(context) {
  const m = /extension\/([^/]+)\/([^/]+)\//.exec(context?.localId || '');
  return m ? { appId: m[1], envId: m[2] } : null;
}

export const projectUrl = (context, key) => `${context.siteUrl}/browse/${key}`;
export const issueUrl = (context, key) => `${context.siteUrl}/browse/${key}`;

// The Trade Board is a jira:projectPage, served under the project at /apps/<appId>/<environmentId>.
export function tradeBoardUrl(context, key) {
  const ids = appAndEnv(context);
  return ids ? `${context.siteUrl}/jira/software/projects/${key}/apps/${ids.appId}/${ids.envId}` : projectUrl(context, key);
}

// Open in a new tab through the host, since the app runs in a sandboxed frame.
export const openNew = (url) => (e) => {
  if (e) e.preventDefault();
  router.open(url);
};

// The Handshake setup page (jira:adminPage) lives at /jira/settings/apps/<appId>/<environmentId>.
export function setupUrl(context) {
  const m = /extension\/([^/]+)\/([^/]+)\//.exec(context?.localId || '');
  return m ? `${context.siteUrl}/jira/settings/apps/${m[1]}/${m[2]}` : `${context.siteUrl}/jira/settings/apps`;
}

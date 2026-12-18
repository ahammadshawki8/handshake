// Pure sample data (Plan.md F1). Kept apart from sample.js so tests can load it without the Forge runtime.

export const SCRUM_TEMPLATE = 'com.pyxis.greenhopper.jira:gh-simplified-scrum-classic';
export const SAMPLE = {
  projectName: '[Sample] Northwind Bakery website',
  projectKeyStem: 'NWB',
  deskName: '[Sample] Northwind client requests',
  deskKeyStem: 'NWBCR',
  spaceName: '[Sample] Northwind Bakery',
  spaceKeyStem: 'NWBAKERY',
  price: 3000,
  rate: 30,
  requester: { name: 'Sam Ortiz (Sample)', email: 'sam.northwind.sample@example.com' },
  request: {
    summary: 'Can we add multilingual support?',
    description: 'Many of our customers speak French. Can the website be in English and French?',
  },
};

// 13 tasks, 100 h in total, which is exactly USD 3,000 at USD 30 an hour.
// Only Blog (8 h) + Newsletter (4 h) adds up to the 12 h request, so the solver has one clean exact swap.
// Payment form is flagged optional but Checkout depends on it: that is the blocked swap in the demo.
export const TASKS = [
  { id: 'discovery', role: 'lead', summary: 'Discovery and sitemap', h: 6, priority: 'High', status: 'done' },
  { id: 'design', role: 'design', summary: 'Visual design', h: 14, priority: 'High', status: 'done' },
  { id: 'home', role: 'dev', summary: 'Home page', h: 10, priority: 'High', status: 'indeterminate' },
  { id: 'menu', role: 'dev', summary: 'Menu and product pages', h: 12, priority: 'High' },
  { id: 'catalogue', role: 'dev', summary: 'Product catalogue editor', h: 10, priority: 'Medium' },
  { id: 'payment', role: 'dev', summary: 'Payment form', h: 8, priority: 'Medium', optional: true },
  { id: 'checkout', role: 'dev', summary: 'Online checkout', h: 10, priority: 'High' },
  { id: 'blog', role: 'content', summary: 'Blog', h: 8, priority: 'Medium', optional: true },
  { id: 'newsletter', role: 'content', summary: 'Newsletter signup', h: 4, priority: 'Low', optional: true },
  { id: 'instagram', role: 'content', summary: 'Instagram feed', h: 3, priority: 'Low', optional: true },
  { id: 'locator', role: 'dev', summary: 'Store locator map', h: 6, priority: 'Medium', optional: true },
  { id: 'contact', role: 'dev', summary: 'Contact form', h: 3, priority: 'Medium' },
  { id: 'launch', role: 'lead', summary: 'Launch and QA', h: 6, priority: 'High' },
];
// [blocker, blocked]: the hard chain Payment form -> Online checkout -> Launch and QA, plus design before pages.
export const LINKS = [
  ['payment', 'checkout'],
  ['checkout', 'launch'],
  ['design', 'home'],
  ['design', 'menu'],
];

export const STEPS = [
  { id: 'project', label: 'Create the sample project' },
  { id: 'tasks', label: 'Add 13 estimated tasks' },
  { id: 'links', label: 'Link dependencies, set progress and owners' },
  { id: 'contract', label: 'Write the contract in Confluence' },
  { id: 'connect', label: 'Connect the project: USD 3,000 at USD 30/h' },
  { id: 'desk', label: 'Create the client requests desk' },
  { id: 'requestType', label: 'Add the "Ask for a change" request type' },
  { id: 'people', label: 'Add Sam (asks) and you (approves)' },
  { id: 'linkContract', label: 'Link the contract' },
  { id: 'lock', label: 'Lock the approved scope' },
  { id: 'request', label: 'Sam asks for multilingual support' },
];

// DEV ONLY. Loaded by main.tsx when running `npm run dev`; never part of the production build.
// SAMPLE CONTENT: fictional people and cases so pages can be previewed locally without a
// Power Pages runtime. Nothing here is written to Dataverse.
//
// URL switches (remembered for the browser tab):
//   ?as=anon | user | admin | norole   who is signed in (norole = signed in, no Customer role)
//   ?mock=normal | empty | error | slow   data state for the list, detail and thread
// Defaults can also come from VITE_MOCK_AS / VITE_MOCK_STATE (used for automated screenshots).

const ADMIN_ROLE = 'Customer Admin';
const USER_ROLE = 'Customer User';

const ME = { contactId: '11111111-1111-4111-8111-111111111111', firstName: 'Sam', lastName: 'Rivera', email: 'sam.rivera@example.com' };
const COLLEAGUE = { contactId: '22222222-2222-4222-8222-222222222222', name: 'Jordan Lee' };

type Persona = 'anon' | 'user' | 'admin' | 'norole';
type MockState = 'normal' | 'empty' | 'error' | 'slow';

function remember<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get(key);
  if (fromUrl && (allowed as readonly string[]).includes(fromUrl)) sessionStorage.setItem(`cp-${key}`, fromUrl);
  const stored = sessionStorage.getItem(`cp-${key}`);
  return stored && (allowed as readonly string[]).includes(stored) ? (stored as T) : fallback;
}

const persona = remember<Persona>('as', ['anon', 'user', 'admin', 'norole'], (import.meta.env.VITE_MOCK_AS as Persona) || 'anon');
const state = remember<MockState>('mock', ['normal', 'empty', 'error', 'slow'], (import.meta.env.VITE_MOCK_STATE as MockState) || 'normal');

interface MockCase {
  cr_caseid: string;
  cr_casetitle: string;
  cr_casenumber: string;
  statuscode: number;
  cr_priority: number;
  cr_category: number;
  cr_description: string;
  cr_resolutiontype: number | null;
  cr_resolutionnotes: string;
  createdon: string;
  contactId: string;
}

interface MockComment {
  cr_casecommentid: string;
  caseId: string;
  cr_commenttitle: string;
  cr_comment: string;
  cr_authortype: number;
  contactId: string | null;
  createdon: string;
}

const STATUS_LABEL: Record<number, string> = { 1: 'New', 100000000: 'In Progress', 100000001: 'On Hold', 100000002: 'Waiting on Requester', 2: 'Resolved', 100000003: 'Cancelled' };
const PRIORITY_LABEL: Record<number, string> = { 100000000: 'Low', 100000001: 'Normal', 100000002: 'High', 100000003: 'Critical' };

const daysAgo = (days: number, hour = 9) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
};

let seq = 1042;
const uuid = () => crypto.randomUUID();
const mkCase = (c: Omit<MockCase, 'cr_caseid' | 'cr_casenumber'>): MockCase => ({ ...c, cr_caseid: uuid(), cr_casenumber: `CASE-0${seq--}` });

const cases: MockCase[] = [
  mkCase({ cr_casetitle: 'Laptop will not charge after the docking station update', statuscode: 100000002, cr_priority: 100000002, cr_category: 100000000, cr_description: 'Since Monday my laptop shows "plugged in, not charging" when it is on the desk dock. It charges fine with the travel charger. Asset tag is on the underside if you need it.', cr_resolutiontype: null, cr_resolutionnotes: '', createdon: daysAgo(1, 10), contactId: ME.contactId }),
  mkCase({ cr_casetitle: 'Meeting room 4B screen flickers during video calls', statuscode: 100000000, cr_priority: 100000001, cr_category: 100000002, cr_description: 'The wall screen in 4B flickers every few seconds once a call starts. Happens with both laptops we tried.', cr_resolutiontype: null, cr_resolutionnotes: '', createdon: daysAgo(2, 14), contactId: ME.contactId }),
  mkCase({ cr_casetitle: 'Payroll system down for the whole finance team', statuscode: 1, cr_priority: 100000003, cr_category: 100000001, cr_description: 'Nobody in finance can sign in to the payroll system. The page shows a server error. Payroll runs on Thursday.', cr_resolutiontype: null, cr_resolutionnotes: '', createdon: daysAgo(0, 8), contactId: COLLEAGUE.contactId }),
  mkCase({ cr_casetitle: 'Access to the shared drawings folder for a new starter', statuscode: 100000001, cr_priority: 100000001, cr_category: 100000003, cr_description: 'Our new site engineer starts on the 14th and needs read access to the shared drawings folder.', cr_resolutiontype: null, cr_resolutionnotes: '', createdon: daysAgo(4, 11), contactId: ME.contactId }),
  mkCase({ cr_casetitle: 'Printer on level 2 jams on double-sided printing', statuscode: 2, cr_priority: 100000000, cr_category: 100000000, cr_description: 'Every double-sided job jams on the second page.', cr_resolutiontype: 100000000, cr_resolutionnotes: 'Replaced the worn duplex roller. Test prints ran clean on both sides.', createdon: daysAgo(9, 9), contactId: ME.contactId }),
  mkCase({ cr_casetitle: 'Spreadsheet add-in crashes when exporting the monthly report', statuscode: 2, cr_priority: 100000001, cr_category: 100000001, cr_description: 'The reporting add-in closes the spreadsheet when I export.', cr_resolutiontype: 100000002, cr_resolutionnotes: 'Export as CSV first while the vendor fixes the add-in. We will update you when the patch is out.', createdon: daysAgo(15, 16), contactId: COLLEAGUE.contactId }),
  mkCase({ cr_casetitle: 'Badge does not open the car park barrier', statuscode: 100000003, cr_priority: 100000000, cr_category: 100000002, cr_description: 'My badge works on the doors but not the barrier.', cr_resolutiontype: null, cr_resolutionnotes: '', createdon: daysAgo(21, 8), contactId: ME.contactId }),
  ...Array.from({ length: 9 }, (_, i) =>
    mkCase({ cr_casetitle: `Software licence renewal request ${i + 1}`, statuscode: i % 3 === 0 ? 2 : 100000000, cr_priority: 100000001, cr_category: 100000001, cr_description: 'Renewal for an expiring design software licence.', cr_resolutiontype: i % 3 === 0 ? 100000000 : null, cr_resolutionnotes: i % 3 === 0 ? 'Licence renewed for 12 months.' : '', createdon: daysAgo(25 + i * 3, 10), contactId: i % 2 ? COLLEAGUE.contactId : ME.contactId }),
  ),
];

const comments: MockComment[] = [];
const addMockComment = (caseId: string, body: string, authorType: number, contactId: string | null, createdon: string) =>
  comments.push({ cr_casecommentid: uuid(), caseId, cr_commenttitle: body.slice(0, 60), cr_comment: body, cr_authortype: authorType, contactId, createdon });

addMockComment(cases[0].cr_caseid, 'Thanks for raising this. Could you tell us which dock model is on your desk? There is a label on the back of the dock.', 100000001, null, daysAgo(1, 11));
addMockComment(cases[0].cr_caseid, 'It says WD19 on the back. The light on the dock is white, not amber.', 100000000, ME.contactId, daysAgo(1, 12));
addMockComment(cases[0].cr_caseid, 'That model needs a firmware update after last week\'s change. We can push it remotely. Are you at your desk tomorrow morning between 9 and 10?', 100000001, null, daysAgo(0, 9));
addMockComment(cases[1].cr_caseid, 'An engineer is booked to check the cabling in 4B on Thursday morning.', 100000001, null, daysAgo(1, 9));
addMockComment(cases[4].cr_caseid, 'We replaced the duplex roller. Let us know if it jams again.', 100000001, null, daysAgo(7, 15));
addMockComment(cases[4].cr_caseid, 'Working perfectly now, thank you.', 100000000, ME.contactId, daysAgo(7, 16));

const contactName = (id: string | null) => (id === ME.contactId ? `${ME.firstName} ${ME.lastName}` : id === COLLEAGUE.contactId ? COLLEAGUE.name : null);

function visibleCases(): MockCase[] {
  if (persona === 'anon') return [];
  return persona === 'admin' ? cases : cases.filter((c) => c.contactId === ME.contactId);
}

function serializeCase(c: MockCase) {
  return {
    cr_caseid: c.cr_caseid,
    cr_casetitle: c.cr_casetitle,
    cr_casenumber: c.cr_casenumber,
    statuscode: c.statuscode,
    'statuscode@OData.Community.Display.V1.FormattedValue': STATUS_LABEL[c.statuscode],
    cr_priority: c.cr_priority,
    'cr_priority@OData.Community.Display.V1.FormattedValue': PRIORITY_LABEL[c.cr_priority],
    cr_category: c.cr_category,
    cr_description: c.cr_description,
    cr_resolutiontype: c.cr_resolutiontype,
    cr_resolutionnotes: c.cr_resolutionnotes,
    createdon: c.createdon,
    _cr_customercontact_value: c.contactId,
    '_cr_customercontact_value@OData.Community.Display.V1.FormattedValue': contactName(c.contactId),
  };
}

function applyFilter(list: MockCase[], filter: string | null): MockCase[] {
  if (!filter) return list;
  let result = list;
  const contact = filter.match(/_cr_customercontact_value eq ([0-9a-f-]+)/);
  if (contact) result = result.filter((c) => c.contactId === contact[1]);
  const status = filter.match(/statuscode eq (\d+)/);
  if (status) result = result.filter((c) => c.statuscode === Number(status[1]));
  const priority = filter.match(/cr_priority eq (\d+)/);
  if (priority) result = result.filter((c) => c.cr_priority === Number(priority[1]));
  const search = filter.match(/contains\(cr_casetitle,'((?:[^']|'')*)'\)/);
  if (search) {
    const term = search[1].replace(/''/g, "'").toLowerCase();
    result = result.filter((c) => c.cr_casetitle.toLowerCase().includes(term) || c.cr_casenumber.toLowerCase().includes(term));
  }
  return result;
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function handle(url: URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const path = url.pathname;

  if (path === '/_layout/tokenhtml') {
    return new Response('<input name="__RequestVerificationToken" type="hidden" value="dev-token" />');
  }

  const isRead = method === 'GET';
  await wait(state === 'slow' && isRead ? 60_000 : 450);
  if (state === 'error' && isRead) return json({ error: { code: '500', message: 'Simulated server error' } }, 500);
  if (persona === 'anon') return json({ error: { code: '401', message: 'Sign in required' } }, 401);

  const caseById = path.match(/^\/_api\/cr_cases\(([0-9a-f-]+)\)$/);
  if (caseById && isRead) {
    const found = visibleCases().find((c) => c.cr_caseid === caseById[1]);
    return found && state !== 'empty' ? json(serializeCase(found)) : json({ error: { code: '404', message: 'Not found' } }, 404);
  }

  if (path === '/_api/cr_cases' && isRead) {
    const pageSize = Number(new Headers(init?.headers).get('Prefer')?.match(/maxpagesize=(\d+)/)?.[1] ?? 10);
    const skip = Number(url.searchParams.get('$skiptoken') ?? 0);
    const all = state === 'empty' ? [] : applyFilter(visibleCases(), url.searchParams.get('$filter')).sort((a, b) => b.createdon.localeCompare(a.createdon));
    const page = all.slice(skip, skip + pageSize);
    const next = skip + pageSize < all.length ? new URL(url) : null;
    next?.searchParams.set('$skiptoken', String(skip + pageSize));
    return json({ value: page.map(serializeCase), '@odata.count': all.length, ...(next ? { '@odata.nextLink': next.pathname + next.search } : {}) });
  }

  if (path === '/_api/cr_cases' && method === 'POST') {
    const body = JSON.parse(String(init?.body ?? '{}'));
    const created = mkCase({ cr_casetitle: body.cr_casetitle, statuscode: 1, cr_priority: body.cr_priority, cr_category: body.cr_category, cr_description: body.cr_description, cr_resolutiontype: null, cr_resolutionnotes: '', createdon: new Date().toISOString(), contactId: ME.contactId });
    cases.unshift(created);
    return json(null, 204, { 'OData-EntityId': `${url.origin}/_api/cr_cases(${created.cr_caseid})` });
  }

  if (path === '/_api/cr_casecomments' && isRead) {
    const caseId = url.searchParams.get('$filter')?.match(/_cr_case_value eq ([0-9a-f-]+)/)?.[1];
    const list = state === 'empty' ? [] : comments.filter((c) => c.caseId === caseId).sort((a, b) => a.createdon.localeCompare(b.createdon));
    return json({
      value: list.map((c) => ({
        cr_casecommentid: c.cr_casecommentid,
        cr_commenttitle: c.cr_commenttitle,
        cr_comment: c.cr_comment,
        cr_authortype: c.cr_authortype,
        createdon: c.createdon,
        _cr_authorcontact_value: c.contactId,
        '_cr_authorcontact_value@OData.Community.Display.V1.FormattedValue': contactName(c.contactId),
      })),
    });
  }

  if (path === '/_api/cr_casecomments' && method === 'POST') {
    const body = JSON.parse(String(init?.body ?? '{}'));
    const caseId = String(body['cr_Case@odata.bind']).match(/\(([0-9a-f-]+)\)/)?.[1] ?? '';
    addMockComment(caseId, body.cr_comment, body.cr_authortype, ME.contactId, new Date().toISOString());
    return json(null, 204, { 'OData-EntityId': `${url.origin}/_api/cr_casecomments(${comments[comments.length - 1].cr_casecommentid})` });
  }

  if (path.startsWith('/_api/contacts(') && isRead) {
    return json({ _parentcustomerid_value: '33333333-3333-4333-8333-333333333333', '_parentcustomerid_value@Microsoft.Dynamics.CRM.lookuplogicalname': 'account' });
  }

  return json({ error: { code: '404', message: `No dev mock for ${method} ${path}` } }, 404);
}

export function installDevPortal() {
  if (persona !== 'anon') {
    window.Microsoft = {
      Dynamic365: {
        Portal: {
          User: {
            userName: ME.email,
            firstName: ME.firstName,
            lastName: ME.lastName,
            email: ME.email,
            contactId: ME.contactId,
            userRoles: persona === 'norole' ? ['Authenticated Users'] : ['Authenticated Users', persona === 'admin' ? ADMIN_ROLE : USER_ROLE],
          },
        },
      },
    };
  }

  window.__CP_DEV__ = {
    signIn: () => {
      sessionStorage.setItem('cp-as', 'user');
      window.location.assign('/cases');
    },
    signOut: () => {
      sessionStorage.setItem('cp-as', 'anon');
      window.location.assign('/');
    },
  };

  const realFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, window.location.origin);
    if (url.origin === window.location.origin && (url.pathname.startsWith('/_api/') || url.pathname === '/_layout/tokenhtml')) {
      return handle(url, init);
    }
    return realFetch(input, init);
  };
}

// Server-side tests for the Service Desk app.
// Creates temporary "ZZ TEST" records, checks behaviour, then deletes them.
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node tests/api-tests.js
const { dv, one } = require('./dataverse');

const CHOICE = { HARDWARE_FAULT: 100000000, SOFTWARE: 100000001, ACCESS_REQUEST: 100000003, NORMAL: 100000001, CRITICAL: 100000003 };
const STATUS = { NEW: 1, RESOLVED: 2 };

const results = [];
const check = (name, pass, detail = '') => {
  results.push(pass);
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ` (${detail})` : ''}`);
};
const created = { cases: [], sites: [] };

async function mkSite(name) {
  await dv('POST', 'cr_sites', { cr_sitename: name, cr_sitecode: 'ZZ' });
  const id = (await one('cr_sites', `cr_sitename eq '${name}'`, 'cr_siteid')).cr_siteid;
  created.sites.push(id);
  return id;
}
async function mkCase(title, body, me) {
  await dv('POST', 'cr_cases', { cr_casetitle: title, 'cr_RequestedBy@odata.bind': `/systemusers(${me})`, ...body });
  const row = await one('cr_cases', `cr_casetitle eq '${title}'`, 'cr_caseid,cr_casenumber,cr_escalated,statuscode,statecode');
  created.cases.push(row.cr_caseid);
  return row;
}
const viewRows = async name => {
  const v = await one('savedqueries', `returnedtypecode eq 'cr_case' and name eq '${name}'`, 'savedqueryid');
  return (await dv('GET', `cr_cases?savedQuery=${v.savedqueryid}`)).value.map(r => r.cr_casetitle);
};

(async () => {
  try {
    const me = (await dv('GET', 'WhoAmI')).UserId;

    // Auto-number + rule 1 (entity scope, so it also runs server-side)
    const siteId = await mkSite('ZZ TEST Site');
    const c1 = await mkCase('ZZ TEST critical', { cr_priority: CHOICE.CRITICAL, cr_category: CHOICE.SOFTWARE, 'cr_Site@odata.bind': `/cr_sites(${siteId})` }, me);
    check('Case Number is auto-generated as CASE-#####', /^CASE-\d{5}$/.test(c1.cr_casenumber || ''), c1.cr_casenumber);
    check('Rule 1: a Critical case created via the API is escalated', c1.cr_escalated === true);

    const c2 = await mkCase('ZZ TEST normal', { cr_priority: CHOICE.NORMAL, cr_category: CHOICE.SOFTWARE }, me);
    check('Rule 1: a Normal case is not escalated', c2.cr_escalated === false);
    await dv('PATCH', `cr_cases(${c2.cr_caseid})`, { cr_priority: CHOICE.CRITICAL });
    check('Rule 1: raising priority to Critical later escalates it', (await dv('GET', `cr_cases(${c2.cr_caseid})?$select=cr_escalated`)).cr_escalated === true);

    check('A new case starts in status reason "New"', c1.statecode === 0 && c1.statuscode === STATUS.NEW);

    // Restrict Delete on Site -> Case
    let blocked = false;
    try { await dv('DELETE', `cr_sites(${siteId})`); created.sites = created.sites.filter(s => s !== siteId); } catch { blocked = true; }
    check('Restrict Delete: a Site with cases cannot be deleted', blocked);

    await dv('PATCH', `cr_cases(${c1.cr_caseid})`, { statecode: 1, statuscode: STATUS.RESOLVED });
    const r1 = await dv('GET', `cr_cases(${c1.cr_caseid})?$select=statecode,statuscode`);
    check('A case can be closed as "Resolved"', r1.statecode === 1 && r1.statuscode === STATUS.RESOLVED);

    // Views
    check('View "Critical & Escalated" picks up the escalated case', (await viewRows('Critical & Escalated')).includes('ZZ TEST normal'));
    check('View "Resolved Cases" picks up the resolved case', (await viewRows('Resolved Cases')).includes('ZZ TEST critical'));
    check('View "Unassigned Cases" runs and excludes closed cases', !(await viewRows('Unassigned Cases')).includes('ZZ TEST critical'));

    // Business rules + BPF definition
    const rules = (await dv('GET', "workflows?$select=name,statecode&$filter=primaryentity eq 'cr_case' and category eq 2 and type eq 1")).value;
    check('4 business rules exist on Case and are all active', rules.length === 4 && rules.every(r => r.statecode === 1), `${rules.length} rules`);
    const bpf = await one('workflows', "uniquename eq 'cr_caseresolutionprocess' and type eq 1", 'workflowid,statecode');
    check('BPF "Case Resolution Process" is active', !!bpf && bpf.statecode === 1);
    const stages = (await dv('GET', `processstages?$select=stagename&$filter=_processid_value eq ${bpf.workflowid}`)).value.map(s => s.stagename.trim());
    check('BPF has stages Identify, Approve, Diagnose and Resolve', ['Identify', 'Approve', 'Diagnose', 'Resolve'].every(s => stages.includes(s)), stages.join(', '));

    // Every BPF instance follows exactly one branch
    const inst = (await dv('GET', 'cr_caseresolutionprocesses?$select=traversedpath')).value;
    const names = {};
    (await dv('GET', `processstages?$select=processstageid,stagename&$filter=_processid_value eq ${bpf.workflowid}`)).value.forEach(s => { names[s.processstageid] = s.stagename.trim(); });
    const paths = inst.map(i => (i.traversedpath || '').split(',').map(id => names[id]));
    check('No case goes through both Approve and Diagnose', paths.every(p => !(p.includes('Approve') && p.includes('Diagnose'))), `${paths.length} instances`);
  } catch (e) {
    check('Test run', false, e.message);
  } finally {
    for (const id of created.cases) await dv('DELETE', `cr_cases(${id})`).catch(() => console.log('cleanup failed for case', id));
    for (const id of created.sites) await dv('DELETE', `cr_sites(${id})`).catch(() => console.log('cleanup failed for site', id));
    console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
    process.exit(results.every(Boolean) ? 0 : 1);
  }
})();

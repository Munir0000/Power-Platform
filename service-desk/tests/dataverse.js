// Minimal Dataverse Web API helper for the Service Desk tests.
// Auth: an Azure CLI token for the environment (run `az login` first).
// Config: DATAVERSE_URL, e.g. https://yourorg.crm.dynamics.com
const { execSync } = require('child_process');

const BASE = (process.env.DATAVERSE_URL || '').replace(/\/+$/, '');
if (!BASE) {
  console.error('Set DATAVERSE_URL to your environment URL, e.g. https://yourorg.crm.dynamics.com');
  process.exit(2);
}

let token;
function getToken() {
  if (!token) {
    token = execSync(`az account get-access-token --resource ${BASE} --query accessToken -o tsv`, { encoding: 'utf8' }).trim();
  }
  return token;
}

async function dv(method, path, body) {
  const res = await fetch(`${BASE}/api/data/v9.2/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'OData-Version': '4.0',
      'OData-MaxVersion': '4.0',
      Prefer: 'odata.include-annotations="*"',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const one = async (set, filter, select) => (await dv('GET', `${set}?$select=${select}&$filter=${encodeURIComponent(filter)}`)).value[0];

module.exports = { BASE, dv, one };

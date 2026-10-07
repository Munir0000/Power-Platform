// Reads the signed-in contact's company (Company Name -> account) through the
// "My profile" Self-scope permission, so new cases can carry Customer Account.

import { apiRequest } from '../powerPagesApi';

const LOOKUP_TYPE = 'Microsoft.Dynamics.CRM.lookuplogicalname';

let cachedCompany: { contactId: string; accountId: string | null } | null = null;

export async function getMyCompanyId(contactId: string): Promise<string | null> {
  if (cachedCompany?.contactId === contactId) return cachedCompany.accountId;
  const row = await apiRequest<Record<string, unknown>>(`/_api/contacts(${contactId})?$select=_parentcustomerid_value`);
  const id = row['_parentcustomerid_value'];
  const type = row[`_parentcustomerid_value@${LOOKUP_TYPE}`];
  // Company Name can point at an account or a contact; only an account is a company.
  const accountId = typeof id === 'string' && (type === undefined || type === 'account') ? id : null;
  cachedCompany = { contactId, accountId };
  return accountId;
}

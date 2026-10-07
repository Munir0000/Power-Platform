// Case and case-comment operations against the Power Pages Web API.
// Search, filters, sorting and paging all run server-side in the OData query.

import {
  apiRequest,
  buildUrl,
  formattedValue,
  idFromEntityUrl,
  odataString,
} from '../powerPagesApi';
import {
  AUTHOR_TYPE,
  CASE_ORIGIN,
  type CaseComment,
  type CaseDetail,
  type CaseListQuery,
  type CasePage,
  type CasePriority,
  type CaseStatus,
  type CaseSummary,
  type CaseCategory,
  type NewCaseInput,
} from '../../types/portal';

const CASES = 'cr_cases';
const COMMENTS = 'cr_casecomments';

const LIST_COLUMNS = [
  'cr_caseid',
  'cr_casetitle',
  'cr_casenumber',
  'statuscode',
  'cr_priority',
  'createdon',
  '_cr_customercontact_value',
].join(',');

const DETAIL_COLUMNS = [
  LIST_COLUMNS,
  'cr_description',
  'cr_category',
  'cr_resolutiontype',
  'cr_resolutionnotes',
].join(',');

const COMMENT_COLUMNS = [
  'cr_casecommentid',
  'cr_commenttitle',
  'cr_comment',
  'cr_authortype',
  '_cr_authorcontact_value',
  'createdon',
].join(',');

type Row = Record<string, unknown>;
interface Collection {
  value: Row[];
  '@odata.nextLink'?: string;
  '@odata.count'?: number;
}

const str = (row: Row, key: string): string => (typeof row[key] === 'string' ? (row[key] as string) : '');
const num = (row: Row, key: string): number | null => (typeof row[key] === 'number' ? (row[key] as number) : null);

function toSummary(row: Row): CaseSummary {
  return {
    id: str(row, 'cr_caseid'),
    title: str(row, 'cr_casetitle'),
    caseNumber: str(row, 'cr_casenumber'),
    status: (num(row, 'statuscode') ?? 1) as CaseStatus,
    priority: num(row, 'cr_priority') as CasePriority | null,
    createdOn: str(row, 'createdon'),
    contactName: formattedValue(row, '_cr_customercontact_value'),
  };
}

function toDetail(row: Row): CaseDetail {
  return {
    ...toSummary(row),
    description: str(row, 'cr_description'),
    category: num(row, 'cr_category') as CaseCategory | null,
    resolutionType: num(row, 'cr_resolutiontype'),
    resolutionNotes: str(row, 'cr_resolutionnotes'),
    customerContactId: (row['_cr_customercontact_value'] as string | null) ?? null,
  };
}

function toComment(row: Row): CaseComment {
  return {
    id: str(row, 'cr_casecommentid'),
    title: str(row, 'cr_commenttitle'),
    body: str(row, 'cr_comment'),
    authorType: num(row, 'cr_authortype'),
    authorContactId: (row['_cr_authorcontact_value'] as string | null) ?? null,
    authorName: formattedValue(row, '_cr_authorcontact_value'),
    createdOn: str(row, 'createdon'),
  };
}

function caseFilter(query: CaseListQuery, contactId: string): string | undefined {
  const clauses: string[] = [];
  if (query.scope === 'mine') clauses.push(`_cr_customercontact_value eq ${contactId}`);
  if (query.status !== null) clauses.push(`statuscode eq ${query.status}`);
  if (query.priority !== null) clauses.push(`cr_priority eq ${query.priority}`);
  const term = query.search.trim();
  if (term) {
    const literal = odataString(term);
    clauses.push(`(contains(cr_casetitle,${literal}) or contains(cr_casenumber,${literal}))`);
  }
  return clauses.length ? clauses.join(' and ') : undefined;
}

/** First page of cases for the query; follow `nextLink` with listCasesPage. */
export async function listCases(query: CaseListQuery, contactId: string, signal?: AbortSignal): Promise<CasePage> {
  const url = buildUrl(CASES, {
    $select: LIST_COLUMNS,
    $filter: caseFilter(query, contactId),
    $orderby: 'createdon desc',
    $count: 'true',
  });
  return listCasesPage(url, query.pageSize, signal);
}

export async function listCasesPage(url: string, pageSize: number, signal?: AbortSignal): Promise<CasePage> {
  const data = await apiRequest<Collection>(url, { prefer: [`odata.maxpagesize=${pageSize}`], signal });
  return {
    items: data.value.map(toSummary),
    nextLink: data['@odata.nextLink'] ?? null,
    totalCount: data['@odata.count'] ?? null,
  };
}

export async function getCase(id: string, signal?: AbortSignal): Promise<CaseDetail> {
  const row = await apiRequest<Row>(`/_api/${CASES}(${id})?$select=${DETAIL_COLUMNS}`, { signal });
  return toDetail(row);
}

export interface CaseOwner {
  contactId: string;
  accountId: string | null;
}

/** Creates a portal case for the signed-in contact and returns the new case id. */
export async function createCase(input: NewCaseInput, owner: CaseOwner): Promise<string> {
  const body: Record<string, unknown> = {
    cr_casetitle: input.title.trim(),
    cr_description: input.description.trim(),
    cr_category: input.category,
    cr_priority: input.priority,
    cr_origin: CASE_ORIGIN.Portal,
    'cr_CustomerContact@odata.bind': `/contacts(${owner.contactId})`,
  };
  if (owner.accountId) body['cr_CustomerAccount@odata.bind'] = `/accounts(${owner.accountId})`;

  const result = await apiRequest<{ entityUrl?: string | null }>(`/_api/${CASES}`, { method: 'POST', body });
  const id = idFromEntityUrl(result.entityUrl ?? null);
  if (!id) throw new Error('The case was created but its reference was not returned.');
  return id;
}

export async function listComments(caseId: string, signal?: AbortSignal): Promise<CaseComment[]> {
  const url = buildUrl(COMMENTS, {
    $select: COMMENT_COLUMNS,
    $filter: `_cr_case_value eq ${caseId}`,
    $orderby: 'createdon asc',
  });
  const rows: Row[] = [];
  let next: string | undefined = url;
  while (next) {
    const data: Collection = await apiRequest<Collection>(next, { prefer: ['odata.maxpagesize=200'], signal });
    rows.push(...data.value);
    next = data['@odata.nextLink'];
  }
  return rows.map(toComment);
}

const commentTitle = (body: string): string => {
  const singleLine = body.replace(/\s+/g, ' ').trim();
  return singleLine.length > 80 ? `${singleLine.slice(0, 77)}...` : singleLine;
};

/** Adds a customer comment to a case and returns it as stored. */
export async function addComment(caseId: string, body: string, contactId: string): Promise<CaseComment> {
  const payload = {
    cr_commenttitle: commentTitle(body),
    cr_comment: body.trim(),
    cr_authortype: AUTHOR_TYPE.Customer,
    'cr_Case@odata.bind': `/${CASES}(${caseId})`,
    'cr_AuthorContact@odata.bind': `/contacts(${contactId})`,
  };
  const result = await apiRequest<{ entityUrl?: string | null }>(`/_api/${COMMENTS}`, { method: 'POST', body: payload });
  return {
    id: idFromEntityUrl(result.entityUrl ?? null) ?? crypto.randomUUID(),
    title: payload.cr_commenttitle,
    body: payload.cr_comment,
    authorType: AUTHOR_TYPE.Customer,
    authorContactId: contactId,
    authorName: null,
    createdOn: new Date().toISOString(),
  };
}

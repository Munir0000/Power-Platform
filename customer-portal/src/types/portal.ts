// Domain types and choice values for the Customer Portal.
// Logical names and option values were read from Dataverse (Development).

export const CASE_STATUS = {
  New: 1,
  InProgress: 100000000,
  OnHold: 100000001,
  WaitingOnRequester: 100000002,
  Resolved: 2,
  Cancelled: 100000003,
} as const;

export type CaseStatus = (typeof CASE_STATUS)[keyof typeof CASE_STATUS];

export const STATUS_OPTIONS: ReadonlyArray<{ value: CaseStatus; label: string }> = [
  { value: CASE_STATUS.New, label: 'New' },
  { value: CASE_STATUS.InProgress, label: 'In Progress' },
  { value: CASE_STATUS.OnHold, label: 'On Hold' },
  { value: CASE_STATUS.WaitingOnRequester, label: 'Waiting on Requester' },
  { value: CASE_STATUS.Resolved, label: 'Resolved' },
  { value: CASE_STATUS.Cancelled, label: 'Cancelled' },
];

export const CASE_PRIORITY = {
  Low: 100000000,
  Normal: 100000001,
  High: 100000002,
  Critical: 100000003,
} as const;

export type CasePriority = (typeof CASE_PRIORITY)[keyof typeof CASE_PRIORITY];

export const PRIORITY_OPTIONS: ReadonlyArray<{ value: CasePriority; label: string }> = [
  { value: CASE_PRIORITY.Low, label: 'Low' },
  { value: CASE_PRIORITY.Normal, label: 'Normal' },
  { value: CASE_PRIORITY.High, label: 'High' },
  { value: CASE_PRIORITY.Critical, label: 'Critical' },
];

export const CASE_CATEGORY = {
  HardwareFault: 100000000,
  Software: 100000001,
  Facilities: 100000002,
  AccessRequest: 100000003,
  Other: 100000004,
} as const;

export type CaseCategory = (typeof CASE_CATEGORY)[keyof typeof CASE_CATEGORY];

export const CATEGORY_OPTIONS: ReadonlyArray<{ value: CaseCategory; label: string }> = [
  { value: CASE_CATEGORY.HardwareFault, label: 'Hardware fault' },
  { value: CASE_CATEGORY.Software, label: 'Software' },
  { value: CASE_CATEGORY.Facilities, label: 'Facilities' },
  { value: CASE_CATEGORY.AccessRequest, label: 'Access request' },
  { value: CASE_CATEGORY.Other, label: 'Other' },
];

export const RESOLUTION_TYPE_LABELS: Record<number, string> = {
  100000000: 'Fixed',
  100000001: 'Replaced',
  100000002: 'Workaround',
  100000003: 'No fault found',
};

export const CASE_ORIGIN = { Internal: 100000000, Portal: 100000001 } as const;
export const AUTHOR_TYPE = { Customer: 100000000, Agent: 100000001 } as const;

export const CASE_TITLE_MAX = 100;
export const CASE_DESCRIPTION_MAX = 2000;
export const COMMENT_MAX = 4000;

export interface CaseSummary {
  id: string;
  title: string;
  caseNumber: string;
  status: CaseStatus;
  priority: CasePriority | null;
  createdOn: string;
  contactName: string | null;
}

export interface CaseDetail extends CaseSummary {
  description: string;
  category: CaseCategory | null;
  resolutionType: number | null;
  resolutionNotes: string;
  customerContactId: string | null;
}

export interface CaseComment {
  id: string;
  title: string;
  body: string;
  authorType: number | null;
  authorContactId: string | null;
  authorName: string | null;
  createdOn: string;
}

export interface CaseListQuery {
  search: string;
  status: CaseStatus | null;
  priority: CasePriority | null;
  scope: 'mine' | 'company';
  pageSize: number;
}

export interface CasePage {
  items: CaseSummary[];
  nextLink: string | null;
  totalCount: number | null;
}

export interface NewCaseInput {
  title: string;
  description: string;
  category: CaseCategory;
  priority: CasePriority;
}

export function labelFor<T extends number>(
  options: ReadonlyArray<{ value: T; label: string }>,
  value: T | null | undefined,
): string {
  return options.find((option) => option.value === value)?.label ?? '';
}

export function isClosed(status: CaseStatus): boolean {
  return status === CASE_STATUS.Resolved || status === CASE_STATUS.Cancelled;
}

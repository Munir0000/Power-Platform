// Status reason pills and priority chips: the same shape, colour and position everywhere.
import { AlertIcon } from './Icons';
import {
  CASE_PRIORITY,
  CASE_STATUS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  labelFor,
  type CasePriority,
  type CaseStatus,
} from '../types/portal';

const STATUS_TONE: Record<CaseStatus, string> = {
  [CASE_STATUS.New]: 'new',
  [CASE_STATUS.InProgress]: 'progress',
  [CASE_STATUS.OnHold]: 'hold',
  [CASE_STATUS.WaitingOnRequester]: 'waiting',
  [CASE_STATUS.Resolved]: 'resolved',
  [CASE_STATUS.Cancelled]: 'cancelled',
};

const PRIORITY_TONE: Record<CasePriority, string> = {
  [CASE_PRIORITY.Low]: 'low',
  [CASE_PRIORITY.Normal]: 'normal',
  [CASE_PRIORITY.High]: 'high',
  [CASE_PRIORITY.Critical]: 'critical',
};

export function StatusPill({ status }: { status: CaseStatus }) {
  const label = labelFor(STATUS_OPTIONS, status) || 'Unknown';
  return (
    <span className="status-pill" data-tone={STATUS_TONE[status] ?? 'hold'}>
      <span className="status-pill__dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export function PriorityChip({ priority }: { priority: CasePriority | null }) {
  if (priority === null) return <span className="priority-chip" data-tone="none">Not set</span>;
  const label = labelFor(PRIORITY_OPTIONS, priority);
  const critical = priority === CASE_PRIORITY.Critical;
  return (
    <span className="priority-chip" data-tone={PRIORITY_TONE[priority]}>
      {critical && <AlertIcon size={14} strokeWidth={2.25} />}
      {label}
      <span className="visually-hidden"> priority</span>
    </span>
  );
}

// Designed loading, empty and error states shared by every data view.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, InboxIcon, PlusIcon, RefreshIcon } from './Icons';

export function Skeleton({ width = '100%', height = '1rem', radius }: { width?: string; height?: string; radius?: string }) {
  return <span className="skeleton" style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}

export function LoadingRegion({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      {children}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  message: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, message, action, icon }: EmptyStateProps) {
  return (
    <div className="state-block">
      <span className="state-block__icon" aria-hidden="true">{icon ?? <InboxIcon size={24} />}</span>
      <h2 className="state-block__title">{title}</h2>
      <p className="state-block__message">{message}</p>
      {action && <div className="state-block__action">{action}</div>}
    </div>
  );
}

export function RaiseCaseLink({ label = 'Raise a case' }: { label?: string }) {
  return (
    <Link to="/cases/new" className="button button--primary">
      <PlusIcon size={18} />
      {label}
    </Link>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div className="state-block state-block--error" role="alert">
      <span className="state-block__icon" aria-hidden="true"><AlertIcon size={24} /></span>
      <h2 className="state-block__title">{title}</h2>
      <p className="state-block__message">{message}</p>
      {onRetry && (
        <div className="state-block__action">
          <button type="button" className="button button--secondary" onClick={onRetry}>
            <RefreshIcon size={18} />
            Try again
          </button>
        </div>
      )}
    </div>
  );
}

import { useEffect } from 'react';

const SITE_NAME = 'Customer Portal';

export function usePageTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} — ${SITE_NAME}` : SITE_NAME;
  }, [page]);
}

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : dateTimeFormat.format(date);
}

export function useDebouncedValue<T>(value: T, delay: number, apply: (value: T) => void) {
  useEffect(() => {
    const timer = window.setTimeout(() => apply(value), delay);
    return () => window.clearTimeout(timer);
    // apply is a state setter; only the value should restart the timer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, delay]);
}

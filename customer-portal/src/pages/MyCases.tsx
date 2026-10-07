import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Switch } from '@base-ui/react/switch';
import { useSession } from '../session/session';
import { formatDate, useDebouncedValue, usePageTitle } from '../shared/format';
import { listCases, listCasesPage } from '../shared/services/caseService';
import { SignPanel } from '../components/SignPanel';
import { SelectField } from '../components/SelectField';
import { PriorityChip, StatusPill } from '../components/Badges';
import { EmptyState, ErrorState, LoadingRegion, RaiseCaseLink, Skeleton } from '../components/States';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, SearchIcon } from '../components/Icons';
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type CasePage,
  type CasePriority,
  type CaseStatus,
  type CaseSummary,
} from '../types/portal';

const PAGE_SIZE = 10;

const STATUS_FILTER = [{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS.map((o) => ({ value: String(o.value), label: o.label }))];
const PRIORITY_FILTER = [{ value: '', label: 'All priorities' }, ...PRIORITY_OPTIONS.map((o) => ({ value: String(o.value), label: o.label }))];

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; page: CasePage };

function CaseTable({ cases }: { cases: CaseSummary[] }) {
  return (
    <table className="case-table">
      <caption className="visually-hidden">Cases, newest first</caption>
      <thead>
        <tr>
          <th scope="col">Case</th>
          <th scope="col">Status</th>
          <th scope="col">Priority</th>
          <th scope="col">Created on</th>
        </tr>
      </thead>
      <tbody>
        {cases.map((item) => (
          <tr key={item.id}>
            <td>
              <div className="case-table__case">
                <Link to={`/cases/${item.id}`} className="case-link">
                  {item.title}
                </Link>
                <span className="case-number">{item.caseNumber}</span>
              </div>
            </td>
            <td><StatusPill status={item.status} /></td>
            <td><PriorityChip priority={item.priority} /></td>
            <td className="case-table__date">{formatDate(item.createdOn)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CaseCards({ cases }: { cases: CaseSummary[] }) {
  return (
    <ul className="case-cards">
      {cases.map((item) => (
        <li key={item.id} className="case-card">
          <Link to={`/cases/${item.id}`} className="case-link case-card__title">
            {item.title}
          </Link>
          <span className="case-number">{item.caseNumber}</span>
          <div className="case-card__meta">
            <StatusPill status={item.status} />
            <PriorityChip priority={item.priority} />
            <span className="case-card__date">
              <span className="visually-hidden">Created on </span>
              {formatDate(item.createdOn)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <LoadingRegion label="Loading cases">
      <ul className="case-skeleton">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="case-skeleton__row">
            <span className="case-skeleton__title">
              <Skeleton width={`${70 - i * 7}%`} height="1rem" />
              <Skeleton width="6rem" height="0.75rem" />
            </span>
            <Skeleton width="7.5rem" height="1.5rem" radius="999px" />
            <Skeleton width="4.5rem" height="1.5rem" radius="4px" />
            <Skeleton width="6rem" height="0.875rem" />
          </li>
        ))}
      </ul>
    </LoadingRegion>
  );
}

export default function MyCases() {
  const { user, isCustomerAdmin } = useSession();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [companyView, setCompanyView] = useState(false);
  const [pageLinks, setPageLinks] = useState<Array<string | null>>([null]);
  const [pageIndex, setPageIndex] = useState(0);
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const scope = isCustomerAdmin && companyView ? 'company' : 'mine';
  usePageTitle(scope === 'company' ? 'Company cases' : 'My cases');
  useDebouncedValue(searchInput, 350, setSearch);

  // Any change to the query starts again at page 1.
  useEffect(() => {
    setPageLinks([null]);
    setPageIndex(0);
  }, [search, status, priority, scope]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    setState({ kind: 'loading' });
    const link = pageLinks[pageIndex];
    const request = link
      ? listCasesPage(link, PAGE_SIZE, controller.signal)
      : listCases(
          {
            search,
            status: status ? (Number(status) as CaseStatus) : null,
            priority: priority ? (Number(priority) as CasePriority) : null,
            scope,
            pageSize: PAGE_SIZE,
          },
          user.contactId,
          controller.signal,
        );
    request
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ kind: 'ready', page });
        setPageLinks((links) => {
          const next = links.slice(0, pageIndex + 1);
          next[pageIndex + 1] = page.nextLink;
          return next;
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ kind: 'error', message: error instanceof Error ? error.message : 'Unknown error' });
      });
    return () => controller.abort();
    // pageLinks is written by this effect; reading the current link is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, search, status, priority, scope, pageIndex, reloadKey]);

  const goToPage = useCallback((index: number) => {
    setPageIndex(index);
    resultsRef.current?.focus();
  }, []);

  const filtersActive = Boolean(search || status || priority);
  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setPriority('');
  };

  const total = state.kind === 'ready' ? state.page.totalCount : null;
  const totalPages = total !== null ? Math.max(1, Math.ceil(total / PAGE_SIZE)) : null;
  const hasNext = Boolean(pageLinks[pageIndex + 1]);

  return (
    <div className="page">
      <SignPanel
        title={scope === 'company' ? 'Company cases' : 'My cases'}
        description={scope === 'company' ? 'Every case raised by people at your company.' : 'Cases you have raised with the service desk.'}
        actions={
          isCustomerAdmin ? (
            <label className="switch-field">
              <Switch.Root className="switch" checked={companyView} onCheckedChange={setCompanyView}>
                <Switch.Thumb className="switch__thumb" />
              </Switch.Root>
              Show all company cases
            </label>
          ) : undefined
        }
      />

      <div className="page__body">
        <div role="search" className="toolbar" aria-label="Search and filter cases">
          <div className="field field--compact toolbar__search">
            <label className="field__label" htmlFor="case-search">Search</label>
            <div className="input-icon">
              <SearchIcon size={18} />
              <input
                id="case-search"
                type="search"
                className="input"
                placeholder="Title or case number"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                enterKeyHint="search"
                autoComplete="off"
              />
            </div>
          </div>
          <SelectField id="filter-status" label="Status" options={STATUS_FILTER} value={status} onChange={setStatus} compact placeholder="All statuses" />
          <SelectField id="filter-priority" label="Priority" options={PRIORITY_FILTER} value={priority} onChange={setPriority} compact placeholder="All priorities" />
        </div>

        <section className="results" aria-labelledby="results-title">
          <div className="results__header">
            <h2 id="results-title" className="results__title" tabIndex={-1} ref={resultsRef}>
              Cases
            </h2>
            <p className="results__count" aria-live="polite">
              {state.kind === 'ready' && total !== null && total > 0 && `${total} ${total === 1 ? 'case' : 'cases'}`}
            </p>
            {filtersActive && (
              <button type="button" className="text-button" onClick={clearFilters}>
                <CloseIcon size={16} />
                Clear filters
              </button>
            )}
          </div>

          <div className="results__panel">
            {state.kind === 'loading' && <ListSkeleton />}

            {state.kind === 'error' && (
              <ErrorState
                title="We couldn't load your cases"
                message="Check your connection and try again. If it keeps happening, the service desk may be doing maintenance."
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            )}

            {state.kind === 'ready' && state.page.items.length === 0 && (
              filtersActive ? (
                <EmptyState
                  title="No cases match"
                  message="Try a different search or clear the filters to see all your cases."
                  action={
                    <button type="button" className="button button--secondary" onClick={clearFilters}>
                      Clear filters
                    </button>
                  }
                />
              ) : (
                <EmptyState
                  title="No cases yet"
                  message={scope === 'company' ? 'Nobody at your company has raised a case yet.' : 'Raise your first case and the service desk will take it from there.'}
                  action={<RaiseCaseLink />}
                />
              )
            )}

            {state.kind === 'ready' && state.page.items.length > 0 && (
              <>
                <CaseTable cases={state.page.items} />
                <CaseCards cases={state.page.items} />
              </>
            )}
          </div>

          {state.kind === 'ready' && (pageIndex > 0 || hasNext) && (
            <nav className="pager" aria-label="Pages">
              <button type="button" className="button button--secondary button--sm" disabled={pageIndex === 0} onClick={() => goToPage(pageIndex - 1)}>
                <ChevronLeftIcon size={18} />
                Previous
              </button>
              <span className="pager__label" aria-live="polite">
                Page {pageIndex + 1}
                {totalPages !== null && ` of ${totalPages}`}
              </span>
              <button type="button" className="button button--secondary button--sm" disabled={!hasNext} onClick={() => goToPage(pageIndex + 1)}>
                Next
                <ChevronRightIcon size={18} />
              </button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}

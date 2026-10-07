import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSession } from '../session/session';
import { formatDate, formatDateTime, usePageTitle } from '../shared/format';
import { ApiError } from '../shared/powerPagesApi';
import { addComment, getCase, listComments } from '../shared/services/caseService';
import { SignPanel } from '../components/SignPanel';
import { PriorityChip, StatusPill } from '../components/Badges';
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from '../components/States';
import { useNotify } from '../components/Toasts';
import { AlertIcon, ArrowLeftIcon, ChatIcon, SendIcon } from '../components/Icons';
import {
  AUTHOR_TYPE,
  CATEGORY_OPTIONS,
  COMMENT_MAX,
  RESOLUTION_TYPE_LABELS,
  isClosed,
  labelFor,
  type CaseComment,
  type CaseDetail as CaseDetailData,
} from '../types/portal';

type Load<T> = { kind: 'loading' } | { kind: 'error'; notFound: boolean } | { kind: 'ready'; data: T };

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function CasePass({ data }: { data: CaseDetailData }) {
  const resolved = data.resolutionType !== null || data.resolutionNotes;
  return (
    <article className="case-pass" aria-labelledby="case-title">
      <div className="case-pass__head">
        <span className="case-number case-number--lg">{data.caseNumber}</span>
        <h2 id="case-title" className="case-pass__title">{data.title}</h2>
      </div>
      <dl className="case-pass__cells">
        <div className="case-pass__cell">
          <dt>Status</dt>
          <dd><StatusPill status={data.status} /></dd>
        </div>
        <div className="case-pass__cell">
          <dt>Priority</dt>
          <dd><PriorityChip priority={data.priority} /></dd>
        </div>
        <div className="case-pass__cell">
          <dt>Category</dt>
          <dd>{labelFor(CATEGORY_OPTIONS, data.category) || 'Not set'}</dd>
        </div>
        <div className="case-pass__cell">
          <dt>Created on</dt>
          <dd>{formatDate(data.createdOn)}</dd>
        </div>
      </dl>
      <div className="case-pass__section">
        <h3 className="case-pass__label">Description</h3>
        <p className="case-pass__text">{data.description || 'No description was given.'}</p>
      </div>
      {resolved && (
        <div className="case-pass__section case-pass__section--resolution">
          <h3 className="case-pass__label">
            Resolution{data.resolutionType !== null && `: ${RESOLUTION_TYPE_LABELS[data.resolutionType] ?? ''}`}
          </h3>
          {data.resolutionNotes && <p className="case-pass__text">{data.resolutionNotes}</p>}
        </div>
      )}
    </article>
  );
}

function PassSkeleton() {
  return (
    <LoadingRegion label="Loading case">
      <div className="case-pass case-pass--skeleton">
        <Skeleton width="7rem" height="0.875rem" />
        <Skeleton width="70%" height="1.5rem" />
        <div className="case-pass__cells">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="case-pass__cell">
              <Skeleton width="4rem" height="0.75rem" />
              <Skeleton width="6rem" height="1.5rem" radius="999px" />
            </div>
          ))}
        </div>
        <Skeleton width="100%" height="0.875rem" />
        <Skeleton width="85%" height="0.875rem" />
      </div>
    </LoadingRegion>
  );
}

function Message({ comment, myContactId, fresh }: { comment: CaseComment; myContactId: string; fresh: boolean }) {
  const fromAgent = comment.authorType === AUTHOR_TYPE.Agent;
  const mine = !fromAgent && comment.authorContactId === myContactId;
  const author = fromAgent ? 'Service desk' : mine ? 'You' : comment.authorName ?? 'Customer';
  return (
    <li className={`bubble ${fromAgent ? 'bubble--agent' : 'bubble--customer'}`} data-fresh={fresh ? '' : undefined}>
      <div className="bubble__meta">
        <span className="bubble__author">{author}</span>
        <time className="bubble__time" dateTime={comment.createdOn}>{formatDateTime(comment.createdOn)}</time>
      </div>
      <p className="bubble__body">{comment.body}</p>
    </li>
  );
}

function ThreadSkeleton() {
  return (
    <LoadingRegion label="Loading conversation">
      <ul className="thread">
        {[64, 48, 72].map((width, i) => (
          <li key={i} className={`bubble bubble--skeleton ${i % 2 ? 'bubble--customer' : 'bubble--agent'}`}>
            <Skeleton width="5rem" height="0.75rem" />
            <Skeleton width={`${width}%`} height="0.875rem" />
          </li>
        ))}
      </ul>
    </LoadingRegion>
  );
}

export default function CaseDetail() {
  const { id = '' } = useParams();
  const { user } = useSession();
  const notify = useNotify();
  const [caseState, setCaseState] = useState<Load<CaseDetailData>>({ kind: 'loading' });
  const [thread, setThread] = useState<Load<CaseComment[]>>({ kind: 'loading' });
  const [freshId, setFreshId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  usePageTitle(caseState.kind === 'ready' ? `${caseState.data.caseNumber} ${caseState.data.title}` : 'Case');

  useEffect(() => {
    if (!user) return;
    if (!GUID.test(id)) {
      setCaseState({ kind: 'error', notFound: true });
      return;
    }
    const controller = new AbortController();
    setCaseState({ kind: 'loading' });
    setThread({ kind: 'loading' });
    getCase(id, controller.signal)
      .then((data) => !controller.signal.aborted && setCaseState({ kind: 'ready', data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const notFound = error instanceof ApiError && (error.isNotFound || error.isForbidden);
        setCaseState({ kind: 'error', notFound });
      });
    listComments(id, controller.signal)
      .then((data) => !controller.signal.aborted && setThread({ kind: 'ready', data }))
      .catch(() => !controller.signal.aborted && setThread({ kind: 'error', notFound: false }));
    return () => controller.abort();
  }, [id, user, reloadKey]);

  useEffect(() => {
    if (freshId) threadEndRef.current?.scrollIntoView({ block: 'nearest' });
  }, [freshId]);

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (!user || sending) return;
    const body = draft.trim();
    if (!body) {
      setSendError('Write a message before sending.');
      composerRef.current?.focus();
      return;
    }
    if (body.length > COMMENT_MAX) {
      setSendError(`Keep your message to ${COMMENT_MAX} characters or fewer.`);
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      const comment = await addComment(id, body, user.contactId);
      setThread((current) => (current.kind === 'ready' ? { kind: 'ready', data: [...current.data, comment] } : { kind: 'ready', data: [comment] }));
      setFreshId(comment.id);
      setDraft('');
      notify('Comment sent', 'success', 'The service desk will see it on the case.');
    } catch {
      setSendError('Your comment was not sent. It is still in the box, so you can try again.');
      notify('Comment not sent', 'error');
    } finally {
      setSending(false);
    }
  }

  function onComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) send();
  }

  const back = (
    <Link to="/cases" className="back-link">
      <ArrowLeftIcon size={18} />
      My cases
    </Link>
  );

  if (caseState.kind === 'error') {
    return (
      <div className="page">
        <SignPanel title={caseState.notFound ? 'Case not found' : 'Case unavailable'} back={back} />
        <div className="page__body page__body--narrow">
          {caseState.notFound ? (
            <EmptyState
              title="We can't find this case"
              message="It may have been mistyped, or it belongs to someone you can't see cases for."
              action={<Link to="/cases" className="button button--primary">Go to my cases</Link>}
            />
          ) : (
            <ErrorState title="We couldn't load this case" message="Check your connection and try again." onRetry={() => setReloadKey((k) => k + 1)} />
          )}
        </div>
      </div>
    );
  }

  const closed = caseState.kind === 'ready' && isClosed(caseState.data.status);

  return (
    <div className="page">
      <SignPanel
        title={caseState.kind === 'ready' ? caseState.data.caseNumber : 'Case'}
        description="Case details and your conversation with the service desk."
        back={back}
      />

      <div className="page__body page__body--detail">
        {caseState.kind === 'ready' ? <CasePass data={caseState.data} /> : <PassSkeleton />}

        <section className="conversation" aria-labelledby="conversation-title">
          <h2 id="conversation-title" className="conversation__title">
            <ChatIcon size={20} />
            Conversation
          </h2>

          {thread.kind === 'loading' && <ThreadSkeleton />}
          {thread.kind === 'error' && (
            <ErrorState title="We couldn't load the conversation" message="The case details are fine. Try loading the messages again." onRetry={() => setReloadKey((k) => k + 1)} />
          )}
          {thread.kind === 'ready' && thread.data.length === 0 && (
            <EmptyState
              icon={<ChatIcon size={24} />}
              title="No messages yet"
              message="The service desk will reply here. Add a comment if anything changes."
            />
          )}
          {thread.kind === 'ready' && thread.data.length > 0 && user && (
            <ol className="thread" aria-label="Messages, oldest first">
              {thread.data.map((comment) => (
                <Message key={comment.id} comment={comment} myContactId={user.contactId} fresh={comment.id === freshId} />
              ))}
            </ol>
          )}
          <div ref={threadEndRef} />

          <form className="composer" onSubmit={send} noValidate>
            {closed && <p className="composer__note">This case is closed. If the problem is back, add a comment and the service desk will see it.</p>}
            <label className="field__label" htmlFor="comment-body">Add a comment</label>
            <div className="composer__box" data-invalid={sendError ? '' : undefined}>
              <textarea
                id="comment-body"
                ref={composerRef}
                className="composer__input"
                rows={3}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  if (sendError) setSendError(null);
                }}
                onKeyDown={onComposerKey}
                placeholder="Write a message to the service desk"
                aria-invalid={sendError ? true : undefined}
                aria-describedby={sendError ? 'comment-error' : 'comment-hint'}
                enterKeyHint="send"
              />
              <button type="submit" className="button button--primary composer__send" disabled={sending || caseState.kind !== 'ready'}>
                <SendIcon size={18} />
                {sending ? 'Sending…' : 'Send'}
              </button>
            </div>
            {draft.length > COMMENT_MAX * 0.9 && (
              <p className="field__count" data-over={draft.trim().length > COMMENT_MAX ? '' : undefined} aria-live="polite">
                {draft.trim().length}/{COMMENT_MAX}
              </p>
            )}
            {sendError ? (
              <p className="field__error" id="comment-error" role="alert">
                <AlertIcon size={16} />
                {sendError}
              </p>
            ) : (
              <p className="field__hint" id="comment-hint">Press Ctrl + Enter to send.</p>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}

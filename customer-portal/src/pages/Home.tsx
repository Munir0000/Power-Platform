import type { CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSession } from '../session/session';
import { usePageTitle } from '../shared/format';
import { AlertIcon, ArrowRightIcon, PlusIcon, RouteRaiseIcon, RouteReplyIcon, RouteTrackIcon, SignInIcon } from '../components/Icons';
import { PriorityChip, StatusPill } from '../components/Badges';
import { CASE_PRIORITY, CASE_STATUS } from '../types/portal';

const ROUTE = [
  {
    icon: RouteRaiseIcon,
    title: 'Raise a case',
    body: 'Tell the service desk what is wrong in four short fields: a title, a description, a category and how urgent it is.',
  },
  {
    icon: RouteTrackIcon,
    title: 'Track its status',
    body: 'Every case shows the status the service desk sets, from New to Resolved, so you never have to chase an email.',
  },
  {
    icon: RouteReplyIcon,
    title: 'Reply in one place',
    body: 'Questions and updates from the service desk appear on the case. Answer them right there.',
  },
];

/** A composed preview of the product itself: what a case looks like once raised. */
function CasePreview() {
  return (
    <figure className="case-preview" aria-label="Example of a case in the portal">
      <div className="case-preview__card">
        <div className="case-preview__meta">
          <span className="case-number">CASE-01042</span>
          <span className="case-preview__badges">
            <StatusPill status={CASE_STATUS.InProgress} />
            <PriorityChip priority={CASE_PRIORITY.High} />
          </span>
        </div>
        <p className="case-preview__title">Laptop will not charge on the desk dock</p>
        <div className="case-preview__thread">
          <div className="bubble bubble--agent">
            <span className="bubble__author">Service desk</span>
            <p>Thanks, we can update the dock remotely. Are you at your desk tomorrow at 9?</p>
          </div>
          <div className="bubble bubble--customer">
            <span className="bubble__author">You</span>
            <p>Yes, I will be in from 8:30.</p>
          </div>
        </div>
      </div>
      <figcaption className="case-preview__caption">Example case</figcaption>
    </figure>
  );
}

const SIGN_IN_MESSAGES: Record<string, string> = {
  external_auth_failed: 'Sign-in didn\x27t complete. Please try again.',
  access_denied: 'Sign-in was cancelled. Please try again when you\x27re ready.',
  no_access: 'Your account isn\x27t set up for the portal yet. Ask your company\x27s portal admin to give you access.',
};

export default function Home() {
  usePageTitle();
  const { user, hasPortalAccess, signIn } = useSession();
  const [params] = useSearchParams();
  const messageKey = params.get('message');
  const signInMessage = messageKey ? SIGN_IN_MESSAGES[messageKey] ?? SIGN_IN_MESSAGES.external_auth_failed : null;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__inner">
          <div className="hero__copy">
            <h1 id="hero-title" className="hero__title">
              Raise and track your IT and facilities support requests in one place.
            </h1>
            <p className="hero__lead">
              Report a problem, follow its progress and talk to the service desk, without chasing emails.
            </p>
            {signInMessage && (
              <div className="hero__alert" role="alert">
                <AlertIcon size={18} />
                <p>{signInMessage}</p>
              </div>
            )}
            <div className="hero__actions">
              {user && hasPortalAccess ? (
                <>
                  <Link to="/cases/new" className="button button--on-dark button--lg">
                    <PlusIcon size={20} />
                    Raise a case
                  </Link>
                  <Link to="/cases" className="button button--ghost-on-dark button--lg">
                    View my cases
                    <ArrowRightIcon size={20} />
                  </Link>
                </>
              ) : user ? null : (
                <>
                  <button type="button" className="button button--on-dark button--lg" onClick={() => signIn('/cases')}>
                    <SignInIcon size={20} />
                    Sign in
                  </button>
                  <p className="hero__note">Use the account your company set up for the portal.</p>
                </>
              )}
            </div>
          </div>
          <CasePreview />
        </div>
      </section>

      <section className="route" aria-labelledby="route-title">
        <div className="route__inner">
          <h2 id="route-title" className="route__title">How it works</h2>
          <ol className="route__steps">
            {ROUTE.map((step, index) => (
              <li key={step.title} className="route-step" style={{ '--i': index } as CSSProperties}>
                <span className="route-step__marker" aria-hidden="true">{index + 1}</span>
                <div className="route-step__body">
                  <h3 className="route-step__title">
                    <step.icon size={20} />
                    {step.title}
                  </h3>
                  <p className="route-step__text">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

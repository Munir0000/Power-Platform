// Route guard: signed-out visitors are sent to sign in and returned here afterwards;
// signed-in contacts without a Customer web role see why they can't use the portal yet.
// UX only: table permissions enforce access on the server.
import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSession } from '../session/session';
import { SignInIcon, UserIcon } from './Icons';

export function RequireSignIn({ children }: { children: ReactNode }) {
  const { user, hasPortalAccess, signIn } = useSession();
  const location = useLocation();
  const returnTo = location.pathname + location.search;

  useEffect(() => {
    if (!user) document.title = 'Sign in required — Customer Portal';
    else if (!hasPortalAccess) document.title = 'Access not set up — Customer Portal';
  }, [user, hasPortalAccess]);

  if (user && hasPortalAccess) return <>{children}</>;

  if (user) {
    return (
      <div className="page page--narrow">
        <div className="state-block">
          <span className="state-block__icon" aria-hidden="true">
            <UserIcon size={24} />
          </span>
          <h1 className="state-block__title">Your account isn't set up for the portal yet</h1>
          <p className="state-block__message">
            You're signed in as {user.displayName}, but you don't have access to cases yet. Ask your company's portal admin to give you access.
          </p>
          <div className="state-block__action">
            <Link to="/" className="button button--secondary">Back to home</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--narrow">
      <div className="state-block">
        <span className="state-block__icon" aria-hidden="true">
          <SignInIcon size={24} />
        </span>
        <h1 className="state-block__title">Sign in to see your cases</h1>
        <p className="state-block__message">Your cases and conversations with the service desk are private to you and your company.</p>
        <div className="state-block__action">
          <button type="button" className="button button--primary" onClick={() => signIn(returnTo)}>
            <SignInIcon size={18} />
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}

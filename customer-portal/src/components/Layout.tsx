import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu } from '@base-ui/react/menu';
import { useSession } from '../session/session';
import { useSessionKeepAlive } from '../session/useSessionKeepAlive';
import { ChevronDownIcon, CloseIcon, MenuIcon, PlusIcon, SignInIcon, UserIcon } from './Icons';

function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="Customer Portal home">
      <span className="wordmark__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <rect x="1" y="1" width="22" height="22" rx="6" fill="currentColor" />
          <path d="M7 12h10M13 8l4 4-4 4" fill="none" stroke="currentColor" style={{ color: 'var(--color-on-primary)' }} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="wordmark__text">Customer Portal</span>
    </Link>
  );
}

function AccountMenu() {
  const { user, isCustomerAdmin, signOut } = useSession();
  if (!user) return null;
  return (
    <Menu.Root>
      <Menu.Trigger className="account-trigger" aria-label={`Account: ${user.displayName}`}>
        <span className="account-trigger__avatar" aria-hidden="true">
          <UserIcon size={18} />
        </span>
        <span className="account-trigger__name">{user.displayName}</span>
        <ChevronDownIcon size={16} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="menu-positioner" sideOffset={8} align="end">
          <Menu.Popup className="menu-popup">
            <div className="menu-popup__header">
              <span className="menu-popup__name">{user.displayName}</span>
              {user.email && <span className="menu-popup__meta">{user.email}</span>}
              <span className="menu-popup__meta">{isCustomerAdmin ? 'Customer Admin' : 'Customer User'}</span>
            </div>
            <Menu.Item className="menu-item" onClick={signOut}>
              Sign out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function Header() {
  const { user, hasPortalAccess, signIn, signOut } = useSession();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [location.pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);
  // My cases stays current on a case, but not on Raise a case.
  const onCases = location.pathname === '/cases' || (location.pathname.startsWith('/cases/') && location.pathname !== '/cases/new');

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Wordmark />
        {user ? (
          <>
            {hasPortalAccess && (
            <nav className="site-nav" aria-label="Main">
              <Link to="/cases" className="site-nav__link" aria-current={onCases ? 'page' : undefined}>
                My cases
              </Link>
            </nav>
            )}
            <div className="site-header__actions">
              {hasPortalAccess && (
                <Link to="/cases/new" className="button button--primary button--sm site-header__raise">
                  <PlusIcon size={18} />
                  <span>Raise a case</span>
                </Link>
              )}
              <div className="site-header__account">
                <AccountMenu />
              </div>
              <button
                type="button"
                className="icon-button site-header__menu-button"
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav"
                onClick={() => setMobileOpen((open) => !open)}
              >
                {mobileOpen ? <CloseIcon /> : <MenuIcon />}
                <span className="visually-hidden">{mobileOpen ? 'Close menu' : 'Open menu'}</span>
              </button>
            </div>
          </>
        ) : (
          <div className="site-header__actions">
            <button type="button" className="button button--secondary button--sm" onClick={() => signIn()}>
              <SignInIcon size={18} />
              Sign in
            </button>
          </div>
        )}
      </div>
      {user && (
        <div id="mobile-nav" className="mobile-nav" hidden={!mobileOpen}>
          {hasPortalAccess && (
          <Link to="/cases" className="mobile-nav__link" aria-current={onCases ? 'page' : undefined}>
            My cases
          </Link>
          )}
          <div className="mobile-nav__account">
            <span className="mobile-nav__name">{user.displayName}</span>
            <button type="button" className="mobile-nav__link mobile-nav__signout" onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { user, signIn } = useSession();
  const location = useLocation();
  const onSessionExpired = useCallback(() => signIn(location.pathname + location.search), [signIn, location.pathname, location.search]);
  useSessionKeepAlive(Boolean(user), onSessionExpired);

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main" className="app-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <span>Customer Portal</span>
          <span className="site-footer__note">Cases you raise here go straight to the service desk.</span>
        </div>
      </footer>
    </div>
  );
}

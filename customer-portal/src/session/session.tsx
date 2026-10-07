// Signed-in portal user, web roles, and sign-in / sign-out.
// Power Pages authentication is server-side (session cookie). These helpers only drive navigation
// and what the UI shows; table permissions enforce access on the server.

import { createContext, useContext, useMemo, type ReactNode } from 'react';

export const WEB_ROLES = {
  customerUser: 'Customer User',
  customerAdmin: 'Customer Admin',
} as const;

interface RawPortalUser {
  userName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  contactId?: string;
  userRoles?: Array<string | { name?: string }>;
}

declare global {
  interface Window {
    Microsoft?: { Dynamic365?: { Portal?: { User?: RawPortalUser; tenant?: string } } };
    __CP_DEV__?: { signIn: () => void; signOut: () => void };
  }
}

export interface PortalUser {
  contactId: string;
  displayName: string;
  email: string;
  roles: string[];
}

export interface Session {
  user: PortalUser | null;
  isCustomerAdmin: boolean;
  isCustomerUser: boolean;
  /** True when the contact holds at least one Customer web role. */
  hasPortalAccess: boolean;
  signIn: (returnTo?: string) => void;
  signOut: () => void;
}

function readPortalUser(): PortalUser | null {
  const raw = window.Microsoft?.Dynamic365?.Portal?.User;
  if (!raw?.contactId) return null;
  const roles = (raw.userRoles ?? [])
    .map((role) => (typeof role === 'string' ? role : role?.name ?? ''))
    .filter(Boolean);
  // For external providers userName is an opaque subject id, so prefer name, then email.
  const displayName = [raw.firstName, raw.lastName].filter(Boolean).join(' ') || raw.email || 'Signed in';
  return { contactId: raw.contactId, displayName, email: raw.email ?? '', roles };
}

const hasRole = (user: PortalUser | null, role: string) =>
  !!user?.roles.some((name) => name.toLowerCase() === role.toLowerCase());

export async function fetchAntiForgeryToken(): Promise<string> {
  const response = await fetch('/_layout/tokenhtml', { credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new Error(`Token request failed (${response.status})`);
  const match = (await response.text()).match(/value="([^"]+)"/);
  if (!match) throw new Error('Token missing from response');
  return match[1];
}

/** Microsoft Entra ID (the site's own tenant): the provider id is derived at runtime, never hardcoded. */
function entraProviderIdentifier(): string | null {
  const tenant = window.Microsoft?.Dynamic365?.Portal?.tenant;
  return tenant ? `https://login.windows.net/${tenant}/` : null;
}

async function signIn(returnTo = '/cases') {
  if (window.__CP_DEV__) return window.__CP_DEV__.signIn();
  const provider = entraProviderIdentifier();
  if (!provider) {
    // Tenant not exposed yet (very early load): fall back to the server sign-in route.
    window.location.assign(`/SignIn?returnUrl=${encodeURIComponent(returnTo)}`);
    return;
  }
  const token = await fetchAntiForgeryToken();
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = `/Account/Login/ExternalLogin?ReturnUrl=${encodeURIComponent(returnTo)}`;
  for (const [name, value] of Object.entries({ __RequestVerificationToken: token, provider })) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

function signOut() {
  if (window.__CP_DEV__) return window.__CP_DEV__.signOut();
  window.location.assign(`/Account/Login/LogOff?returnUrl=${encodeURIComponent('/')}`);
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useMemo<Session>(() => {
    const user = readPortalUser();
    const isCustomerAdmin = hasRole(user, WEB_ROLES.customerAdmin);
    const isCustomerUser = hasRole(user, WEB_ROLES.customerUser);
    return {
      user,
      isCustomerAdmin,
      isCustomerUser,
      hasPortalAccess: isCustomerAdmin || isCustomerUser,
      signIn: (returnTo?: string) => void signIn(returnTo),
      signOut,
    };
  }, []);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside SessionProvider');
  return session;
}

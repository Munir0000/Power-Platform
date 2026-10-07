# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite + TypeScript, built as a Power Pages code site (SPA) on Dataverse. Confirmed by the user.

## Users

- **Customer User**: an employee at a business customer who needs IT or facilities help. Arrives with a problem, wants to raise it and get back to work, and checks back later for progress and replies. Sees only their own cases.
- **Customer Admin**: a coordinator at the same business customer who keeps an eye on every case their company has raised. Sees and comments on all company cases.
- **Visitor (signed out)**: sees the home page and can sign in. Nothing else.
- Internal service agents and managers never use the portal; they work portal cases in the Service Desk model-driven app and reply through case comments that appear on the portal.

## Product Purpose

Replace email as the way external business customers raise and track support requests. Portal cases land in the same Case table the Service Desk agents already work, so nothing is re-keyed. Success: a first-time user raises a case in under a minute without instructions, and can always see where each case stands and what the agent last said.

## Positioning

The portal is a window onto the real service desk, not a separate ticketing system: the status a customer sees is the status reason the agent set, and the conversation on a case is the same comment record the agent replied to.

## Operating Context

- Case categories: Hardware Fault, Software, Facilities, Access Request, Other.
- Priorities: Low, Normal, High, Critical. Critical cases are escalated automatically by a Service Desk business rule.
- Status reasons customers see: New, In Progress, On Hold, Waiting on Requester (active); Resolved, Cancelled (closed).
- Resolution types: Fixed, Replaced, Workaround, No Fault Found, with resolution notes.
- Case numbers follow the Service Desk format (e.g. `CASE-01000`).
- Comments carry an author type (Customer or Agent) and author contact.

## Capabilities and Constraints

- Pages: Home (public), My Cases, New Case, Case Detail. No other pages.
- Customers raise cases (title, description, category, priority), list and search their cases, read case details, and add comments. No delete anywhere.
- Security is Power Pages web roles plus table permissions (Contact, Account, Parent and Self scopes), not Dataverse security roles.
- Internal fields (internal notes, escalated, access approved, asset, site) are never shown or exposed to customers.
- Search, filtering and paging run server-side through the Power Pages Web API.

## Brand Commitments

- Name shown: "Customer Portal" only. No invented company name.
- Colours pinned by the user to match their GitHub README: deep navy #0B1E4A, violet #5B2BA6, teal #0E7490, on clean light neutral surfaces. Gradient only for the home hero and accents.
- One clean sans-serif typeface.

## Evidence on Hand

- No customer logos, testimonials, metrics or response-time commitments exist. Do not invent any (no SLAs, no "average response" figures).

## Product Principles

1. Raising a case is the fastest thing on the site.
2. Status is never hidden: every case shows its status reason and priority the same way everywhere.
3. A case reads as a conversation with the service desk, not a form.
4. Show customers only what is theirs to see.

## Accessibility & Inclusion

WCAG 2.1 AA: contrast, visible focus, full keyboard operation, semantic HTML, labelled inputs. Works at 360px wide with touch-sized targets. Motion fully disabled under prefers-reduced-motion.

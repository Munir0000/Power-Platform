<p align="center">
  <img src="../assets/readme/banners/service-desk.svg" alt="Service Desk: every case guided from intake to resolution" width="100%">
</p>

**A model-driven Power App on Dataverse for internal IT and facilities cases: business rules that react as you type, and a branching business process flow that guides each case to resolution.**

<p>
  <img src="https://img.shields.io/badge/Model--driven%20App-742774?style=flat-square" alt="Model-driven app">
  <img src="https://img.shields.io/badge/Dataverse-088142?style=flat-square" alt="Dataverse">
  <img src="https://img.shields.io/badge/Business%20Process%20Flow-0F6CBD?style=flat-square" alt="Business process flow">
  <img src="https://img.shields.io/badge/Business%20Rules-5B2BA6?style=flat-square" alt="Business rules">
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright">
  <img src="https://img.shields.io/badge/Claude%20Code-D97757?style=flat-square" alt="Claude Code">
  <img src="https://img.shields.io/badge/Tests-27%2F27%20passing-2EAD33?style=flat-square" alt="27 of 27 tests passing">
</p>

<p align="center">
  <img src="docs/images/demo-business-rules.webp" alt="Business rules reacting live on the Case form: Hardware Fault makes Asset required, Access Request reveals Access Approved and re-routes the process to Approve, Critical priority flips Escalated to Yes, and a Resolution Type makes Resolution Notes required" width="100%">
</p>

## The problem

Service requests arrive by email, chat and corridor conversation. Nobody can say which ones are waiting, which are urgent, or why a laptop was replaced instead of repaired. Access requests get actioned without anyone recording the approval, and the same questions are asked at the start of every case.

## What it does

- **One place for every case.** Each case gets a reference (`CASE-01000`), a category, priority, due date, site and, for hardware, the asset at fault. A Quick Create form logs a new case in four fields.
- **Rules that react as you type.** Four business rules keep the form honest without a line of code:
  - **Critical priority escalates automatically.** The rule is table-scoped, so it also fires for cases created by flows, imports or the API.
  - **A hardware fault must name the asset**, and every other category leaves it optional.
  - **A resolution type must be explained** in Resolution Notes.
  - **The Access Approved checkbox only appears for access requests.**
- **A process that branches.** The *Case Resolution Process* business process flow starts every case at **Identify**, then splits:
  - **Access requests go through Approve.** They can't move on until access is approved.
  - **Everything else goes through Diagnose.**
  - **Both paths meet again at Resolve.**
- **Queues that answer real questions.** *My Active Cases*, *Unassigned Cases* (still owned by the person who raised them), *Critical & Escalated*, *All Active Cases* (most urgent first) and *Resolved Cases*.
- **The asset on the case.** A Quick View card shows the asset's tag, status and condition rating without leaving the case.
- **Data you can't lose by accident.** Sites and assets that have cases attached can't be deleted (Restrict Delete), so case history never loses its context.
- **A charts dashboard.** The open workload broken down by priority and by status reason.

## See it in action

Recorded from the running app with Playwright on sample data. Nothing in these recordings was saved.

<table>
<tr>
<td width="50%" valign="top">

**Guided by a branching process.** A hardware fault goes Identify › Diagnose › Resolve. Change the category to Access Request and the process re-routes through Approve on the spot.

<img src="docs/images/demo-bpf.webp" alt="The process bar on a hardware case showing Identify, Diagnose, Resolve, then re-routing through Approve when the category becomes Access Request, and an access case waiting at Approve" width="100%">

</td>
<td width="50%" valign="top">

**From charts to a case.** The charts dashboard, the case queues, a case with its asset card, and Quick Create.

<img src="docs/images/demo-tour.webp" alt="Tour: charts dashboard, All Active Cases, Critical and Escalated and Unassigned views, a case form with the asset quick view, and the Quick Create form" width="100%">

</td>
</tr>
</table>

<details>
<summary><b>More screenshots</b></summary>

| | |
| --- | --- |
| <img src="docs/images/dashboard.png" alt="Case Charts dashboard: cases by priority and cases by status reason"> | <img src="docs/images/view-all-active.png" alt="All Active Cases view sorted by priority then due date"> |
| **Case Charts:** workload by priority and status reason | **All Active Cases:** most urgent first, then soonest due |
| <img src="docs/images/case-form.png" alt="Case form with the business process flow on Diagnose and the asset quick view"> | <img src="docs/images/case-approve.png" alt="Access request case waiting at the Approve stage with Access Approved visible"> |
| **Case form:** process bar and the asset card | **Access request:** waiting at Approve |
| <img src="docs/images/quick-create.png" alt="Quick Create form with title, category, priority and description"> | |
| **Quick Create:** a new case in four fields | |

</details>

## How it's built

```mermaid
erDiagram
  SITE ||--o{ CASE : "Site (Restrict Delete)"
  ASSET ||--o{ CASE : "Asset (Restrict Delete)"
  SITE ||--o{ ASSET : "located at"
  SYSTEMUSER ||--o{ CASE : "Requested By"
  CASE ||--o| CASE_RESOLUTION_PROCESS : "BPF instance"
  CASE {
    autonumber CaseNumber "CASE-{SEQNUM:5}"
    text CaseTitle
    choice Category "global: cr_casecategory"
    choice Priority "global: cr_casepriority"
    datetime DueDate
    boolean Escalated
    boolean AccessApproved
    choice ResolutionType "global: cr_resolutiontype"
    memo ResolutionNotes
    memo InternalNotes
    datetime ResolvedOn
    status StatusReason "New, In Progress, On Hold, Waiting on Requester, Resolved, Cancelled"
  }
```

```mermaid
flowchart LR
  I["Identify<br/>Category · Priority · Site · Asset"] --> C{"Category =<br/>Access Request?"}
  C -- Yes --> A["Approve<br/>Access Approved (required)"]
  C -- No --> D["Diagnose<br/>Description · Due Date"]
  A --> R["Resolve<br/>Resolution Type · Notes · Resolved On"]
  D --> R
```

Design choices visible in the build:

- **The built-in Status Reason, not a custom status column.** Cases open as *New* and close as *Resolved* or *Cancelled*, so the platform's own active/inactive handling, views and charts all work as expected.
- **Global choices** (`cr_casecategory`, `cr_casepriority`, `cr_resolutiontype`), so the same lists can be reused by other tables and flows.
- **Business rules instead of form script.** Each rule is one condition with a ✓ action and an ✕ action, so the "else" behaviour is explicit. Rules 1–3 are table-scoped; the show/hide rule is scoped to the Case form.
- **Reuses the Asset Register's tables.** `cr_site` and `cr_asset` come from the [Portfolio Solution](../solution) unchanged. This app only adds relationships to them and an Asset quick view.
- **No JavaScript.** Every behaviour is declarative and visible in the maker portal.

### Security model

Each role is sized from the work that persona actually does:

| Role | Case | Asset | Site | Case Resolution Process |
| --- | --- | --- | --- | --- |
| **Service Requester** | Create / read / write / append own (User) | No access | Read (Organization) | Create / read / write |
| **Service Agent** | Create / read / write / append / assign (Business Unit), no delete | Read, append to (Business Unit) | Read, append to (Organization) | Create / read / write / append |
| **Service Manager** | Everything incl. delete, assign, share (Organization) | Read, append to (Organization) | Read / write (Organization) | Full |

Business process flow tables are organization-owned, so Dataverse only allows Organization-level privileges on them. In practice a user only sees the process on cases they can already open.

### How it was put together

The data model, forms, views, charts, dashboard, sitemap and security roles are described in a single reviewable **[App Spec](app-spec.json)** and built headlessly with Claude Code's model-apps `app-builder`. The spec is idempotent, so a re-run only fills gaps.

A few requirements were beyond the builder and were finished by hand or with targeted Web API calls:

| Requirement | How it was delivered |
| --- | --- |
| Business rules | The environment rejected rule creation through the API, so the four rules were built in the maker portal ([guide](docs/business-rules-and-bpf-guide.md)) |
| Branching business process flow | Built in the maker portal ([guide](docs/business-rules-and-bpf-guide.md)), then privileges added to the three roles |
| Restrict Delete, status reason labels | Set in the maker portal |
| *Unassigned Cases* (owner = Requested By) | View FetchXML patched with a column comparison (`valueof`) |
| *Cases by Status Reason* pie chart | Created directly, since status reason isn't a regular choice column |
| Dedicated Timeline tab | Open: hand-written timeline markup broke the form's client model (caught by the UI tests), so the move is being done in the form designer instead |
| Dashboard chart tiles | Tile height corrected after the screenshot run showed the charts rendering with zero height |

## Tested

| Suite | What it covers | Result |
| --- | --- | --- |
| [`tests/api-tests.js`](tests/api-tests.js) | Server-side behaviour on temporary records that are deleted afterwards: auto-numbering, rule 1 outside the form, Restrict Delete, status reasons, every view, the four rules and the BPF definition, one branch per case |✅ 14 / 14 |
| [`tests/ui-tests.js`](tests/ui-tests.js) | The live Case form in Playwright, driven through the Client API: all four rules including their "else" branches, BPF routing and re-routing, and the asset quick view. Saving is blocked, and the test proves the record is unchanged | ✅ 13 / 13 |

```bash
az login
export DATAVERSE_URL=https://yourorg.crm.dynamics.com
node tests/api-tests.js

npm i -D playwright
APP_ID=<service desk app id> node tests/ui-tests.js   # first run: sign in in the browser window
```

## How to run / deploy

Prerequisites: a Dataverse environment with the [Portfolio Solution](../solution) imported (it provides `cr_site` and `cr_asset`), and the Power Platform CLI.

1. **Build the app from the spec.** With Claude Code and the model-apps plugin, run `/model-apps:app-builder` and point it at [`app-spec.json`](app-spec.json). The build is idempotent, so you can re-run it safely.
2. **Add the business rules and the business process flow** by following [docs/business-rules-and-bpf-guide.md](docs/business-rules-and-bpf-guide.md).
3. **Assign the roles.** Give each person one *Service* role plus *Basic User*.
4. **Check it.** Run both test suites above.

---

Built by [Munir Ali](https://www.linkedin.com/in/munir-ali-7b9607234/) · [Back to portfolio](../README.md)

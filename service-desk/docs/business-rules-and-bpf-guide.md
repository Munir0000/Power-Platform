# Create the Case business rules and the "Case Resolution Process" BPF

Environment: your **dev** environment · Solution: **Portfolio Solution** (`PortfolioSolution`, prefix `cr`) · Table: **Case** (`cr_case`)

> **Before you start — three things that shape the whole job:**
>
> 1. **Build everything inside the solution, not from the default "Tables" page.** Anything created outside **Portfolio Solution** works, but is silently left out when you export the solution. Every path below starts from **Solutions › Portfolio Solution**.
> 2. **Business rules have a single if / else per rule.** Each of your 4 rules fits that (one condition, a "yes" action, a "no" action), so you build **4 rules**, not more.
> 3. **In a BPF, a required Yes/No field must be *Yes* to move on.** Marking **Access Approved** as required in the Approve stage means a user *cannot* advance an Access Request to Resolve until access is approved. If you ever want "No" to be allowed through, the column would have to be a Choice instead. This guide does what you specified (required).

---

## 1. Open the Case table inside the solution

a. Go to https://make.powerapps.com.
b. Top-right, check the environment picker says your **dev** environment. If it doesn't, select it and pick your **dev** environment.
c. In the left navigation select **Solutions**.
d. Open **Portfolio Solution**.
e. In the left **Objects** pane select **Tables**, then select **Case**.

*Why this matters:* Everything you create from here is automatically added to Portfolio Solution.
*Common mistake to avoid:* Staying in the wrong environment (e.g. a trial or production environment) — the Case table won't be there, or worse, you build in an environment you'll never deploy from.

---

## 2. Create Business Rule 1 — "Escalate critical cases"

**Logic:** If Priority = Critical → set Escalated = Yes.

a. On the Case table page, under **Customizations**, select **Business rules**.
   *(If you don't see it, look for a **Business rules** tile or tab on the table page — the label is the same, the position changes between UI versions.)*
b. Select **+ New business rule** (may read **Add business rule**). The designer opens in a new browser tab with one **Condition** already on the canvas.
c. Top-left, select the rule name (it starts as **New business rule**) and rename it to:
   ```
   Escalate critical cases
   ```
d. Top-right, set **Scope** to **Entity**.
e. On the canvas, select the **Condition** box. In the **Properties** pane on the right:
   - **Display Name:** `Priority is Critical`
   - **Source:** `Entity`
   - **Field:** `Priority`
   - **Operator:** `Equals`
   - **Type:** `Value`
   - **Value:** `Critical`
f. Select **Apply** (bottom of the Properties pane).
g. Open the **Components** tab (next to Properties). Drag **Set Field Value** onto the **+** next to the **✓ check mark** of the condition.
h. With the new action selected, in **Properties**:
   - **Display Name:** `Set Escalated to Yes`
   - **Field:** `Escalated`
   - **Type:** `Value`
   - **Value:** `Yes`
i. Select **Apply**.
j. On the top action bar select **Validate** — wait for the green "Validation successful" message.
k. Select **Save**.
l. Select **Activate** on the action bar, then **Activate** again in the confirmation.
   *(If there is no Activate button in the designer, close the tab, go back to the **Business rules** list, select the rule and choose **Activate**.)*

*Why this matters:* With scope **Entity**, this rule also runs on the server, so cases created by flows, imports or the API get escalated too — not just ones typed into the form.
*Common mistake to avoid:* Forgetting **Apply** after editing properties — the canvas looks right but the values aren't kept, and the rule saves with an empty condition that never fires.

---

## 3. Create Business Rule 2 — "Asset required for hardware faults"

**Logic:** If Category = Hardware Fault → Asset is Business Required; **else** → Asset is Not Business Required.

a. Back on the **Business rules** list, select **+ New business rule**.
b. Rename it:
   ```
   Asset required for hardware faults
   ```
c. **Scope:** `Entity`.
d. Select the **Condition** and set:
   - **Display Name:** `Category is Hardware Fault`
   - **Source:** `Entity` · **Field:** `Category` · **Operator:** `Equals` · **Type:** `Value` · **Value:** `Hardware Fault`
e. Select **Apply**.
f. From **Components**, drag **Set Business Required** onto the **+** next to the **✓**. Set:
   - **Display Name:** `Asset required`
   - **Field:** `Asset`
   - **Status:** `Business Required`
   - Select **Apply**.
g. Drag a second **Set Business Required** onto the **+** next to the **✕ (x)** of the same condition. Set:
   - **Display Name:** `Asset not required`
   - **Field:** `Asset`
   - **Status:** `Not Business Required`
   - Select **Apply**.
h. **Validate** → **Save** → **Activate**.

*Why this matters:* The ✕ branch is your "else" — without it, Asset stays required even after the user changes Category away from Hardware Fault.
*Common mistake to avoid:* Dropping both actions on the ✓ side (the two **+** signs are close together) — the rule validates fine, but Asset is made required and then immediately un-required, so it never looks required.

---

## 4. Create Business Rule 3 — "Resolution notes required with resolution type"

**Logic:** If Resolution Type contains data → Resolution Notes is Business Required; **else** → Not Business Required.

a. **+ New business rule**, rename:
   ```
   Resolution notes required with resolution type
   ```
b. **Scope:** `Entity`.
c. Select the **Condition** and set:
   - **Display Name:** `Resolution Type has a value`
   - **Source:** `Entity` · **Field:** `Resolution Type` · **Operator:** `Contains data`
   - (No **Type**/**Value** is needed — those boxes disappear or grey out for *Contains data*.)
d. **Apply**.
e. Drag **Set Business Required** to the **✓ +**: **Field** `Resolution Notes`, **Status** `Business Required`, **Apply**.
f. Drag **Set Business Required** to the **✕ +**: **Field** `Resolution Notes`, **Status** `Not Business Required`, **Apply**.
g. **Validate** → **Save** → **Activate**.

*Why this matters:* Agents can't record *how* a case was resolved without also explaining it.
*Common mistake to avoid:* Choosing the operator **Equals** with an empty value instead of **Contains data** — it validates, but the condition is never true.

---

## 5. Create Business Rule 4 — "Show access approval for access requests" (Case form only)

**Logic:** If Category = Access Request → show Access Approved; **else** → hide it. Scope: the **Case** form.

a. **+ New business rule**, rename:
   ```
   Show access approval for access requests
   ```
b. **Scope:** select the form named **Case** (not *Entity*, not *All Forms*).
c. Select the **Condition** and set:
   - **Display Name:** `Category is Access Request`
   - **Source:** `Entity` · **Field:** `Category` · **Operator:** `Equals` · **Type:** `Value` · **Value:** `Access Request`
d. **Apply**.
e. Drag **Set Visibility** to the **✓ +**. Set:
   - **Display Name:** `Show Access Approved`
   - **Field:** `Access Approved`
   - **Status:** `Show field`
   - **Apply**.
f. Drag **Set Visibility** to the **✕ +**. Set:
   - **Display Name:** `Hide Access Approved`
   - **Field:** `Access Approved`
   - **Status:** `Hide field`
   - **Apply**.
   *(If the options read slightly differently — e.g. **Visible** / **Not visible** — pick the one meaning shown on ✓ and hidden on ✕.)*
g. **Validate** → **Save** → **Activate**.

*Why this matters:* The approval checkbox is meaningless for non-access cases, so hiding it keeps the form clean.
*Common mistake to avoid:* Leaving scope on **Entity** — it still works on the form, but it no longer matches your spec (form-scoped), and you can't tell from the form itself.

---

## 6. Create the Business Process Flow

> ⚠️ **Before you continue:** Creating BPFs needs a Power Apps/Power Automate **per-user** licence or a Dynamics 365 plan that includes BPFs. If your trial/developer licence doesn't cover it, the **Business process flow** option is missing from the menu or **Create** is greyed out, rather than showing a clear error.

a. Go back to the solution: **Solutions › Portfolio Solution**.
b. On the top bar select **+ New** › **Automation** › **Process** › **Business process flow**.
c. In the panel:
   - **Display name:**
     ```
     Case Resolution Process
     ```
   - **Name:** leave the generated value (it will start with `cr_`) — **write it down**, you'll need it in step 10.
   - **Table:** `Case`
d. Select **Create**. The designer opens with one stage already on the canvas.

*Why this matters:* Creating it from inside the solution puts the BPF — and the hidden table Dataverse creates to store each case's progress — into Portfolio Solution.
*Common mistake to avoid:* Picking the wrong table (e.g. **Case** from Dynamics, if one exists in another environment, or **Asset**) — the designer opens fine, but your Case fields won't appear in the step dropdowns.

---

## 7. Build the "Identify" stage

a. Select the existing stage on the canvas. In **Properties**:
   - **Display Name:** `Identify`
   - **Category:** leave blank, or pick any (e.g. **Identify**) — it only affects reporting.
   - **Apply**.
b. Select **Details** (bottom-right of the stage) to expand it. One empty **Data Step** is already there.
c. Select that data step and set **Data Field:** `Category` → **Apply**.
d. From **Components**, drag a **Data Step** into the Identify stage (drop it under the first step). Set **Data Field:** `Priority` → **Apply**.
e. Repeat for **Site**.
f. Repeat for **Asset**.

The Identify stage now has 4 steps: Category, Priority, Site, Asset.

*Why this matters:* The branching condition can only use fields from the stage *immediately before it* — Category must be in Identify for step 8 to work.
*Common mistake to avoid:* Leaving the default step's **Data Field** empty — validation then fails with an unhelpful "step is incomplete" error that's hard to trace.

---

## 8. Add the branch condition

a. From **Components**, drag **Condition** onto the **+** to the right of the Identify stage.
b. Select the condition. In **Properties**:
   - **Display Name:** `Is Access Request?`
   - **Field:** `Category` · **Operator:** `Equals` · **Type:** `Value` · **Value:** `Access Request`
   - **Apply**.

*Why this matters:* This decides which path each case follows — Access Requests go to Approve, everything else to Diagnose.
*Common mistake to avoid:* Not finding **Category** in the Field dropdown — this means it isn't a step in Identify (step 7c).

---

## 9. Add the two branches and the shared Resolve stage

**Yes path — Approve:**
a. Drag a **Stage** onto the **+** next to the condition's **✓** (Yes) path.
b. Set **Display Name:** `Approve` → **Apply**.
c. Open **Details** on Approve. Select its data step: **Data Field** `Access Approved`, tick **Required** → **Apply**.

**No path — Diagnose:**
d. Drag a **Stage** onto the **+** next to the condition's **✕** (No) path.
e. Set **Display Name:** `Diagnose` → **Apply**.
f. Open **Details**. Set the first data step **Data Field** `Description` → **Apply**.
g. Drag another **Data Step** into Diagnose: **Data Field** `Due Date` → **Apply**.

**Resolve — after Approve:**
h. Drag a **Stage** onto the **+** to the right of **Approve**.
i. Set **Display Name:** `Resolve` → **Apply**.
j. Open **Details**. Add three data steps: `Resolution Type`, `Resolution Notes`, `Resolved On` (one per step, **Apply** after each).

**Merge Diagnose into the same Resolve:**
k. Select the **Diagnose** stage.
l. On the action bar, select **Connector** › **Add Connector** (Microsoft's docs call this "the connector command").
m. Select the **Resolve** stage. A line now runs from Diagnose to Resolve.

> **If you can't find the Connector command:** the label varies between designer versions. Look on the top action bar, or right-click the Diagnose stage, for anything named **Connector** / **Connect**. If none exists in your designer, use the fallback: drag a new **Stage** onto the **+** to the right of **Diagnose**, name it `Resolve` too, and give it the same three steps. Users see identical behaviour; it's just two copies of the stage in the designer.

*Why this matters:* Both paths must end at Resolve; Dataverse requires that all branches either merge into one stage or all end.
*Common mistake to avoid:* Dropping the Approve stage on the **✕** side and Diagnose on the **✓** side — it validates without complaint, but Access Requests then skip approval entirely.

---

## 10. Validate, save, activate, and set security

a. Select **Validate** on the action bar. Fix anything highlighted in red (usually an empty data step).
b. Select **Save**.

> ⚠️ **Before you continue:** Activating makes the flow appear on **every** Case record for anyone with access, immediately — including your 5 test cases.

c. Select **Activate**, then confirm.
d. Select **Edit Security Roles** on the action bar.
e. Set the BPF privileges for each role (the **Business Process Flows** tab of the role page, row **Case Resolution Process**):

| Role | Create | Read | Write | Delete | Append | Append To |
|---|---|---|---|---|---|---|
| **Service Requester** | User | User | User | — | — | — |
| **Service Agent** | Business Unit | Business Unit | Business Unit | — | Business Unit | Business Unit |
| **Service Manager** | Organization | Organization | Organization | Organization | Organization | Organization |

f. **Save** each role.
g. Send me the BPF **Name** from step 6c (it looks like `cr_caseresolutionprocess`). I'll add these privileges to the app spec, so a future rebuild of the roles **keeps** them instead of removing them.

*Why this matters:* By default only System Administrator / System Customizer can see a new BPF — without this, your requesters, agents and managers see no process bar at all.
*Common mistake to avoid:* Skipping step g — the roles are managed by the build tool, which rewrites them to match the spec on every rebuild, silently dropping any BPF privilege the spec doesn't list.

---

## 11. Test it

a. Open the **Service Desk** app (refresh with **Ctrl + F5**).
b. Open **CASE-01002 – Access to Finance shared drive**. The process bar should show **Identify › Approve › Resolve**, and **Access Approved** should be visible on the form.
c. Open **CASE-01001 – Monitor flickering**. The process bar should show **Identify › Diagnose › Resolve**, and **Access Approved** should be hidden.
d. On CASE-01001, change **Priority** to **Critical** → **Escalated** should flip to **Yes** (save to keep, or don't save to discard).
e. On CASE-01001, change **Category** to **Software** → the red asterisk on **Asset** should disappear; change back to **Hardware Fault** → it returns.
f. Go to the **Resolution** tab, pick any **Resolution Type** → **Resolution Notes** gets a red asterisk.

---

## Verification checklist

### Business rules
- [ ] The **Business rules** list for Case shows **4** rules, all with status **Active** (a Draft rule looks identical in the list but does nothing).
- [ ] Rules 1–3 show scope **Entity**; rule 4 shows scope **Case** (the form name).
- [ ] Changing Priority to Critical sets Escalated = Yes **on the form, without saving first**.
- [ ] Asset shows a red asterisk **only** while Category is Hardware Fault — and loses it when you switch Category away (this proves the ✕ branch was dropped on the right side).
- [ ] Access Approved is **hidden** on a brand-new case with no Category yet, and appears only when you pick Access Request.

### Business process flow
- [ ] **Solutions › Portfolio Solution › Processes** (or *Objects › Processes*) lists **Case Resolution Process** with status **Activated** — not just Draft.
- [ ] The solution also contains a table named **Case Resolution Process** (that's the BPF's own table — if it's missing, the flow was created outside the solution).
- [ ] An Access Request case shows **Approve**, a non-access case shows **Diagnose** — if both show the same branch, the condition's ✓/✕ stages are swapped or the condition value is wrong.
- [ ] On an Access Request case, **Next Stage** is blocked until Access Approved = **Yes**.
- [ ] Both branches end at **Resolve** with Resolution Type, Resolution Notes and Resolved On.
- [ ] Signed in as (or impersonating) a user with only **Service Agent** + **Basic User**, the process bar is visible on a case — if the bar is simply absent, the BPF privileges in step 10e weren't saved.
- [ ] You've sent the BPF Name to Claude so the roles spec is updated.

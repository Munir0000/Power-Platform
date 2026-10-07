# Create the Case Comment business rule "Set author type from author"

Environment: **Development** (https://munirdevelopment.crm17.dynamics.com) · Solution: **Portfolio Solution** (`PortfolioSolution`, prefix `cr`) · Table: **Case Comment** (`cr_casecomment`)

**Why:** the portal creates comments through the Web API, so a customer could send `Author Type = Agent` and appear as the service desk. This rule runs on the server (scope **Entity**) and overwrites whatever the client sent: comments written by a portal contact are always **Customer**, comments with no author contact (agents in the Service Desk app) are always **Agent**.

**Logic:** If Author Contact contains data → set Author Type = Customer; else → set Author Type = Agent.

1. Go to https://make.powerapps.com, select the **Development** environment, open **Solutions → Portfolio Solution**.
2. Open **Tables → Case Comment**. Under **Customizations**, select **Business rules → + New business rule**. The designer opens in a new tab.
3. Rename the rule (top left) to:
   ```
   Set author type from author
   ```
4. Top right, set **Scope** to **Entity**. (Entity scope is what makes it run for Web API creates, not just the form.)
5. Select the **Condition** on the canvas. In **Properties**:
   - **Field:** Author Contact
   - **Operator:** Contains data
   - Select **Apply**.
6. From **Components**, drag **Set Field Value** onto the **✓ (yes)** branch:
   - **Field:** Author Type · **Type:** Value · **Value:** Customer → **Apply**.
7. Drag another **Set Field Value** onto the **✗ (no)** branch:
   - **Field:** Author Type · **Type:** Value · **Value:** Agent → **Apply**.
8. Select **Save**, then **Activate**.
9. Back in the solution, confirm the rule is listed and **Active**. Then in a terminal run `pac solution sync` inside `solution/PortfolioSolution` so the rule lands in source control.

**Check it worked (after the portal is deployed):** add a comment on the portal, then open that comment in the Service Desk app. Author Type must be **Customer**. A comment an agent adds in the Service Desk app (no Author Contact) must show **Agent**.

*Common mistake:* leaving **Scope** as **All Forms**. The rule then only runs in forms, and portal (Web API) creates are not protected.

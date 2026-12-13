# Step 8 — Where does a new feature go? (governance)

The menu piled up because every feature got its own sidebar entry. This page is the rule that stops that. Any person or agent adding an admin feature follows it, and the reachability test (`src/components/admin/admin-reachability.test.ts`) enforces the last step.

## The decision tree

1. **Is it a new action on something that already exists?** (export, bulk edit, a template, "send reminder", "duplicate")
   → **Action** (button or menu on that object's page). No nav change. Stop.
2. **Is it a new view of an existing object?** (a student's essays, a class's recordings, a mock's analysis)
   → **Tab or section on that object's page** (contextual nav). Add a deep link from search if staff will look for it. Stop.
3. **Is it a step in an existing workflow?** (a stage of a mock, before/during/after class)
   → **Stage in that workspace.** Stop.
4. **Is it settings for the whole system, or a super-admin tool?**
   → **System group, tucked.** Super-only items are gated server-side with `requireSuperAdminPage()` / `requireSuperAdmin()`; hiding the link is never the gate. Stop.
5. **Is it a new object staff manage** (it has its own list, attributes and lifecycle — check `ia/orca.md`)?
   → New list page **inside the group whose job it serves**, as a **tucked** item first.
6. **Promote from tucked to primary only with data:** ≥ 30 staff views in 30 days, or it is in the staff top-5 tasks vote.
   Demote primary to tucked when it falls below 10 views in 90 days.

Never: a new top-level group (needs a new tree test); a second home for the same action (link to the one home instead); a page reachable only by typed URL.

## Checklist for the PR

- [ ] Which step of the tree did it stop at? Say it in the PR description.
- [ ] Nav entry added to `src/components/admin/admin-nav.ts` with `roles` matching the server gate, `tier: 'tucked'` unless step 6 is met.
- [ ] Page and API gated server-side for the same roles as the nav entry (see `lms-feature-conventions` skill: `isAdminEmail()` is staff-level).
- [ ] `npx vitest run src/components/admin` passes (reachability + no role widened). If you intentionally widen a role, add it to the test's `added` set with a reason.
- [ ] Search synonyms added in `src/components/admin/search/synonyms.ts` for the words staff use.
- [ ] Old URLs keep working (redirect) if anything moves.

## Review cadence

Every 3 months: pull usage (`design-lab/lms/usage/pull-usage.mjs`), apply the promote/demote rule in step 6, and re-run the tree test if a group changed.

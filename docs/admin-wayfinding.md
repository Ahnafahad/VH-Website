# Admin wayfinding: how staff pages link to each other

Staff pages used to be islands: the only way from one to the next was the sidebar. This note sets the
rules for the "Go to" links that now sit at the top of each page, and where they live in code.

## The rules (and where they come from)

1. **Contextual beats global.** A page links to what fits the job on *this* page, not the whole site
   again. (NN/g: contextual navigation adds more value than global navigation.)
2. **Strong information scent.** The label names the destination and the job ("Mark written
   scripts"), plus a live count when one exists ("· 12 waiting"). (NN/g, Information Scent.)
3. **One strongest link.** At most one primary (filled red) link per strip: the usual next step.
   Equal-weight links make people bounce between them. (Nielsen, UX Tigers: don't give ten links
   equal scent.)
4. **Two to four links.** More dilutes scent and wraps on a phone. A page with no natural next stop
   gets none, and that is fine.
5. **Top of the page, same place every time.** Links buried under a long list go unseen. (Drupal
   admin-UX "related links" proposal.) The layout renders the strip above every page's content.
6. **Hierarchy goes in breadcrumbs; sideways jumps go in the strip.** Breadcrumbs show where a page
   sits ("Mocks › IBA Mock 1", last item `aria-current="page"`). The strip is for related pages.
7. **Deep-link to the item.** From a mock, link to *that* mock's results and *its* essay marking, not
   to a generic list. (Backpack/Laravel guidance on linking CRUD screens.)
8. **Never show a link the person can't open.** Filtered by role, and by pages the super admin has
   hidden from an instructor. (Strivacity: permissions still apply to contextual links.)

## Where it lives

| What | File |
|---|---|
| Page → links map, role/hidden filtering (`relatedFor`, `canOpen`) | `src/components/admin/related-nav.ts` (+ `related-nav.test.ts`) |
| Who is looking (role + instructor-hidden pages), provided by the layout | `src/components/admin/AdminNavScope.tsx`, `src/app/admin/layout.tsx` |
| Strip for the current page | `src/components/admin/PageRelatedLinks.tsx` |
| The strip component; drops links the viewer can't open | `src/components/admin/lms/RelatedLinks.tsx` |
| A mock's combined MCQ + written results | `src/app/admin/mocks/[id]/page.tsx`, `src/components/admin/lms/MockResultsClient.tsx` |
| Per-student written status (pure) | `src/lib/mocks/written-status.ts` |

**Placement.** List pages get the strip from the layout, above the page. Item pages (one class, one
student, one test) mark their entry `inline: true` and render `<PageRelatedLinks inline />` under
their own breadcrumb and title, so hierarchy reads top-down. A mock's test page shows only its
"This mock" strip, never two.

To add links for a page, add an entry to `RELATED_PAGES`. The tests check every page has 1–4 links,
at most one primary, and only links to routes the nav knows (or that state their roles).

Item pages build their own deep links with `<RelatedLinks label="This mock" …>`: a mock's results
page (`/admin/mocks/[id]`), each mock card, a mock's test console, and an essay series page.

## The exam journey (instructor marking a mock)

Mocks → mock card → **Results & ranking** (MCQ + written, combined) or **Mark written scripts
(N waiting)** → marking screen. Essay marking → each series shows "Written part of Mock 1" → combined
ranking. Tests & marks files mocks under **Mocks** / **Pre Mocks** automatically, and mock rows carry
**Results & ranking**.

Left out on purpose for now: Today and the overview (hubs already), the marking workspace (focus
mode), PrintDesk, Word Bank, the Feed, and the super-admin area.

Sources: nngroup.com/videos/information-scent · nngroup.com/articles/breadcrumbs ·
uxtigers.com/post/information-scent · drupal.org/node/3325034 ·
backpackforlaravel.com/articles/tutorials/why-you-should-link-your-cruds-and-how-to-do-it ·
docs.strivacity.com/docs/entity-linking-and-contextual-navigation

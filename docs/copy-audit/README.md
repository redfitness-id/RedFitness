# RED FITNESS website copy audit

**Review copy for Marketing, Commercial, Club Operations and Editorial**

Production observed 15 December 2026. Repository baseline `8e7b2b0a2bd0f72ee89d6c205f482f71560bab3b`.

## Executive assessment

RED FITNESS has two distinct writing styles. Much of the sales site relies on celebrity, status and self-improvement language. The Indonesian Article Hub, the club directory and the newer inquiry copy answer questions a prospective member can act on. The weakest public sections promise more than their next step delivers. Membership describes checkout and payment, the trial offers differ, and several corporate and trial buttons lack an action in the audited components.

The **20 canonical pages average 73.9/100** with equal weight per page. The 10 commercial and supporting pages outside the Article Hub, articles and author profile average **57.2/100**. Article Hub, its eight articles and the author profile average **90.6/100**. This is an editorial assessment of decision support and language quality. It does not establish authorship, search rankings or conversion changes.

- **Fix the inquiry promise first.** The membership page is useful when it tells people to choose a club. The next section sends them through Home Club, Passport Access and payment. Lead with the club conversation and the exact questions it can answer.
- **Give Free Trial one operational definition.** The homepage says “1-WEEK FREE MEMBERSHIP” and “full access,” the sticky panel says “Register your first session free,” and Classes says “No strings attached.” Decide the scope and eligibility before approving copy. Treat a request, a confirmed session and a membership as distinct steps.
- **Make proof traceable.** The homepage claims a 4.9/5 rating from 1,000+ members and a starting price of 195k per month. Membership shows 25 clubs and 45,000 members while the directory lists eight clubs. Membership says 7,000 classes per month and Classes says 7,700. These figures may use different periods or populations. The rendered copy does not tell the reader how to interpret them.
- **Review RED Seitai and Pilates health language immediately.** RED Seitai describes skeletal realignment, work on the “root cause,” self-healing, circulation and reduced inflammation. Pilates presents injury prevention, realignment and rehabilitation. Assign a qualified reviewer and Operations owner before approval. Start with descriptions of the technique, session and inquiry process.
- **Use the best existing copy as the model.** The Article Hub explains how to compare membership costs, pick a club and prepare for a session. The directory names branches and services to inquire about. The RED Seitai directory caveat sets an accurate expectation about availability and booking.

## Evidence and route inventory

Start with [routes.csv](routes.csv) for probed URLs and [inventory.csv](inventory.csv) for exact rendered excerpts, scores, copy proposals and ownership. Use the evidence fields when discussing a rewrite. Source references are relative to the audited repository.

| Coverage | Active routes and surfaces | Repository path and source |
| --- | --- | --- |
| Site entry, pricing intent and trial | `/`, `/membership` and trial forms on the home page and across the main layout | `src/routes/sections/index.tsx`, `src/pages/home.tsx`, `src/pages/about-us.tsx`, `src/content/membership.ts`, `src/sections/home/StickyFreeTrial.tsx`, `home-color-presets.tsx` |
| Product and location | `/personal-training`, `/pilates-performer`, `/red-seitai`, `/clubs` | `src/pages/contact-us.tsx`, `src/sections/contact/`, matching product sections and `src/content/` schemas. Branch cards draw from `clubs`. Inquiry labels and routing have component logic. |
| Classes and schedules | `/classes`, `/timetable` | `src/sections/classes/`, `src/sections/timetable/`, relevant CMS fields and live `classes`, `clubs`, `schedules` data. |
| Corporate | Promotional cards on Classes, Timetable and Highlights | `classes/time`, `timetable/cta`, `highlights/cta` in `page_content`. Corresponding CTA buttons have no link or action wired in the audited components. CMS definitions elsewhere do not establish public placement. |
| Supporting | `/highligth`, `/career`, `/coming-soon`, `/maintenance`, `/403`, `/404`, `/500` | `src/routes/sections/main.tsx`, relevant pages, `highlights` and `career` editable fields and shared layouts. |
| Editorial | `/articles`, eight `/articles/:rubric/:id/:slug` results and `/authors/red-fitness` | `src/pages/{articles,article,author}.tsx`, `src/content/articles/index.mjs`, `authors.mjs`, `published-snapshot.mjs`, `src/seo/routes.mjs`. The audited snapshot exports null. Public code selects the repository catalog when the snapshot is absent. |
| Legacy and route constants | Join flow and dashboard resolve to membership. Login resolves home. | `src/routes/paths.ts` and `src/routes/sections/main.tsx`. Isolated pricing/payment/FAQ components or constants do not establish active customer routes. Individual club cards are on the directory. |
| Shared chrome | Nav, footer, analytics consent, trial panel, related guide links | `src/layouts/main/`, `src/analytics/`, `src/sections/articles/article-promo.tsx`. |

The production sitemap listed 20 canonical pages. The audit also checked utility and legacy surfaces registered by the router. It used Chromium-rendered desktop text, expanded FAQs and the sticky trial panel, and source review for the trial response states and CTA wiring. The CSV retains rendered capitalization and line breaks, including split animation text and repeated Material UI labels. Section boundaries and surrounding blank lines are editorial selections. The inventory groups copy by reviewable section. Timetables, carousels and CMS catalogs can change and the captured states are snapshots. Forms were not submitted. No gated CMS or admin content was reviewed. Words embedded in images, off-site WhatsApp replies and an exhaustive device/browser matrix were outside this evidence. The repository SHA is the source-mapping baseline. The deployed artifact SHA and whether a matching CMS override exists were not independently established.

### Scoring

Natural language and commercial clarity carry 25 points each. Brand voice and specificity/credibility carry 15 each. CTA effectiveness and SEO/search intent carry 10 each. Each dimension uses 1–5 and earns its weight multiplied by the rating divided by five. One means actively misleading, unclear or ineffective in context. Two means substantial friction. Three means usable with meaningful gaps. Four means clear with minor improvements. Five means strong for the section's purpose. For sections with no button, CTA measures how the copy supports the next appropriate action. Shared chrome and article promos have separate rows and are excluded from page averages to avoid counting them repeatedly.

| Page | Score / 100 |
| --- | ---: |
| Homepage | 50.2 |
| Membership | 50.4 |
| Personal Training | 55.1 |
| Club directory | 87.1 |
| Classes | 46.8 |
| Timetable | 49.0 |
| Pilates Performer | 72.0 |
| RED Seitai | 56.0 |
| Highlights | 45.7 |
| Career | 60.0 |
| Article Hub | 88 |
| a0001 Membership questions | 93 |
| a0002 Gym near home or work | 93 |
| a0003 First PT session | 90 |
| a0004 First Reformer session | 90 |
| a0005 Reading the timetable | 93 |
| a0006 First week at the gym | 90 |
| a0007 Training log and rest days | 88 |
| a0008 Gym routine around work | 93 |
| RED FITNESS author | 88 |
| Coming soon / Maintenance | 35 / 65 |
| 403 / 404 / 500 | 50 / 67 / 65 |

### Recurring patterns and search implications

- “More than just a gym,” “your full journey,” “level up” and “crush those goals” consume space that could explain branch access, a first visit or trainer feedback. “Rockstar,” “StarMaker,” “swag,” “elite,” “world-class,” “premium” and “holistic” recur across products with different audiences and approval requirements.
- Fragments followed by superlatives recur in headings and cards. “Ultimate training,” “your next level,” “training like a star” and “precision-led” add intensity without clarifying the service. The PT FAQ also contains “ACCESSED” where the intended word appears to be “ASSESSED.”
- Functional English already works in “Find a Club,” “View Timetable” and the Seitai directory caveat. The timetable is harder to scan because it combines Indonesian day names, English period labels and both 12-hour and 24-hour notation. Apply language by complete interaction, including labels, empty states and error messages.
- Commercial pages should match decisions such as whether a club is nearby, what membership costs, what access includes, when classes run and how to contact that branch. Useful Indonesian on-page phrases include “biaya membership gym,” “jadwal kelas per klub” and “Reformer Pilates” with branch names only where confirmed. Use these as readable phrases in customer copy. Article Hub examples already tie search intent to useful internal links.
- The pricing intent gap belongs to Membership and its inquiry handoff. Existing metadata and URLs are retained. Exact prices, branch-dependent inclusions and promotional rates need an owner and review date before appearing in public copy. Error pages returned HTTP 200 in direct probes. If Engineering investigates discoverability later, verify actual not-found responses separately from this copy audit.

## Top 20 opportunities

Ranked by exposure, decision impact, credibility and feasibility. A high rank can require same-day claims review even if the page's implementation group is P1.

| Rank | Opportunity | Change and approval gate |
| ---: | --- | --- |
| 1 | Unify trial offer | Set one duration, inclusions and eligibility across forms and promo cards. Commercial and club Operations approve. |
| 2 | Replace membership checkout language | Replace the payment steps with the verified club inquiry path. Confirm plan names, access and payment handoff. |
| 3 | Resolve RED Seitai clinical-sounding claims | Review realignment, self-healing, root cause, circulation, inflammation and spinal correction. Qualified reviewer and Legal approve the final service facts. |
| 4 | Qualify price and social proof | Verify Rp195.000 equivalent and billing terms, eligible club/plan, rating source, sample and date. Hold unverified claims. |
| 5 | Give trial submissions clear status | Align CTA, required fields, privacy and success/help language. Distinguish pending status from confirmed receipt and booking. |
| 6 | Fix trial promo CTA destinations | Wire or retire inert Classes, Timetable and Highlights buttons after confirming the approved handoff. |
| 7 | Reconcile club and class counts | Define scope, date and source for 25 clubs, 45,000 members, 7,000 and 7,700 monthly classes, and homepage proof figures. |
| 8 | Replace “unlimited” access claims | Show what to ask about classes, club access and reservations until plan-level terms are approved. |
| 9 | Give corporate prospects a real inquiry path | Confirm whether the offering is active and assign a staffed destination before using “Get Proposal.” |
| 10 | Clarify the homepage hero | Name the gym/club and training offer. Keep membership and club discovery prominent. |
| 11 | Repair the PT package comparison | Confirm tier names, footnotes, sessions, inclusions and trainer choice. Replace obsolete rows with an inquiry if needed. |
| 12 | Review Pilates clinical wording | Replace rehabilitation and injury-prevention assertions with verified session format and movement description. |
| 13 | Validate the Pilates menu by club | Confirm formats, duration, levels and instructor credentials before publishing a program as available. |
| 14 | Make PT assessment and FAQ concrete | Explain how a prospect prepares and who can answer assessment and scheduling questions. |
| 15 | Refocus the homepage benefit blocks | Remove repeated slogans and verify club access, WhatsApp hours and response-time claims. |
| 16 | Put class fit before scale | Lead with format and club schedule. Verify details, filters and reservation timing. |
| 17 | Standardize timetable and class microcopy | Use one locale for day, time, slot, empty state and CTA labels. |
| 18 | Verify awards, testimonial and privacy claims | Confirm rating, award and testimonial provenance. Verify privacy links and consent text. |
| 19 | Clarify job listings and application details | HR distinguishes active vacancies from example roles and confirms the recruitment address. |
| 20 | Align Article Hub template labels | Preserve decision-led guides. Localize visible breadcrumb and filter labels where it improves scanning. Keep article URLs, rubric identities and metadata. |

## Implementation backlog

| Priority | Marketing through existing CMS or operational review | Engineering and editorial release |
| --- | --- | --- |
| **P0** Homepage and core conversion | Commercial owns a dated fact sheet for pricing, plan access, inclusions, proof and trial eligibility. Update `membership/what`, `membership/vision`, `membership/team`, and `contact/comparation` fields after approval. Review the shared trial and corporate promo copy with `classes/time`, `timetable/cta`, `highlights/cta`. | Implement homepage copy, both forms, privacy links, confirmation/error states, CTA wiring, and approved removals that change layout. Confirm membership and PT inquiry label overrides against actual component wiring. |
| **P1** Clubs, classes and products | Club Operations checks club addresses, services, Maps and class records. Product owners review `classes/hero`, `classes/signature`, `classes/time`, `contact/fact`, `contact/form`, `pilates-performer/benefits`, `pilates-performer/programs` and RED Seitai section fields. Begin health-claim sign-off immediately. | Update inquiry and map labels, directory search help, timetable states, class card details and fixed inquiry language where necessary. Check each CTA destination and empty state. |
| **P2** Supporting pages and Article Hub | Marketing and HR update `highlights/hero`, `highlights/list`, `career/hero`, `career/culture`, `career/jobs` and `career/cta`. Preserve useful article bodies. Route any selected article corrections through the established Editorial workflow. | Update footer, recovery screens, article breadcrumbs and template CTA labels where approved. Treat CMS V3 Direct Publishing as a separate workstream. The repo baseline describes a reviewed snapshot workflow, so confirm publication authority with Editorial before changing public articles. |

**Approval sequence.** Commercial and Operations approve offer facts and destinations. Product and qualified reviewers approve service and clinical language. Marketing approves a complete section and its labels together. Engineering checks rendered pages, links, focus and form states in non-production before any implementation is accepted. Keep a dated reference for each revised proof point. Where analytics already exist, compare qualified trial inquiries and club inquiry completion alongside click rates to evaluate later changes.

## Proposed brand voice and automated review

The companion [brand voice guide](brand-voice.md) defines vocabulary, headlines, claims and CTAs. Its draft Vale rules apply only to approved copy exports. The draft is scoped to the audit directory and adds no production configuration.

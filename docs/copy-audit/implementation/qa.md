# QA verification

Run from the feature checkout. Use an isolated Supabase fixture host for the browser suites. The test routes intercept all fixture traffic, including synthetic form requests. No tests submit a lead to Production.

| Area | Verification |
| --- | --- |
| Production-mode build | `npm ci` and `npm run build` with fixture configuration. Check the emitted static HTML and shared app shell. |
| Automated unit regressions | `node --test tests/*.test.mjs` covers editorial, SEO, club routing and analytics unit contracts. |
| Commercial responsive browser QA | `tests/commercial-copy-browser.cjs` checks 11 public routes at 1,440, 768 and 390 px, including canonicals, one visible main heading, no horizontal page overflow, class catalog and timetable controls, and held promotional copy. |
| Interactive inquiries and forms | `tests/ux-inquiry-browser.cjs` exercises campaign and service filtering, Maps, club search, keyboard focus, synthetic trial success and uncertain confirmation with no retry. |
| SEO and eight-article regression | `tests/seo-browser.cjs`, `tests/editorial-html.cjs` and `tests/articles-browser.cjs` verify canonical/metadata parity, redirect and noindex behavior, initial HTML with JS disabled, all eight editorial routes, the hub and author. |
| Analytics | Loopback and enabled-origin suites check existing consent, one mocked trial success and WhatsApp event paths. |
| Preview isolation | Vercel Preview uses copy defaults and rejects trial sends locally. Display data such as clubs and classes continue through existing read paths. |
| Direct Publishing V3 | Compare the feature to `feature/editorial-cms-direct-publishing` and verify compatibility without publishing, applying migrations or altering its workflow. |

These checks cover revised labels, links, headings, keyboard controls and responsive layouts. They do not constitute an accessibility certification. The CMS package records public observations and must be reviewed against current privileged rows before any release.

## Recorded results

- The production-mode build passed. Vite reported dependency eval and large-chunk warnings.
- All 23 unit tests passed. The 11-route browser matrix passed at 1,440, 768 and 390 px after correcting tablet grid gutters. Visual review also identified a narrow-screen overlap from the trial tab. The closed mobile trigger now sits at the bottom edge and the open panel retains its own scroll area.
- The inquiry suite passed at 1,440, 390 and 320 px, including keyboard focus restoration, campaign allowlisting, service-filtered WhatsApp links, confirmed and uncertain synthetic requests. The enabled analytics and loopback checks passed with a mocked transport.
- SEO browser regression passed on desktop and mobile. The eight articles, hub and author passed both the interactive editorial regression and the no-JavaScript HTML checks. Protected Vercel HTTP verification checked rewritten page bodies and existing canonicals without changing deployment access.
- The isolated review build used the approved default-copy fixture with zero page_content reads and zero POSTs while testing its trial-submit guard. Exact CMS before/after values were checked for 217 fields in 20 sections.
- A Git merge-tree simulation against CMS V3 Direct Publishing b99f08c9 completed without conflicts and showed no diff from that branch for its workflows, Supabase files or release snapshot.
